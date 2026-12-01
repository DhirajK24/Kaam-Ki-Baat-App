import { useCallback, useEffect, useRef, useState } from "react";
import type { LanguageCode } from "../types/api";

export type VoiceState = "idle" | "listening" | "processing" | "success" | "error";

export type VoiceErrorCode =
  | "unsupported"
  | "permission-denied"
  | "no-speech"
  | "network"
  | "service-unavailable"
  | "language-unsupported"
  | "unknown";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition || w.webkitSpeechRecognition || null) as SpeechRecognitionCtor | null;
}

function mapRecognitionError(errCode: string): VoiceErrorCode {
  switch (errCode) {
    case "not-allowed":
    case "service-not-allowed":
      return "permission-denied";
    case "no-speech":
      return "no-speech";
    case "network":
      return "network";
    case "audio-capture":
      return "service-unavailable";
    case "language-not-supported":
      return "language-unsupported";
    default:
      return "unknown";
  }
}

export function useVoiceRecognition(language: LanguageCode, timeoutMs = 12000) {
  const [state, setState] = useState<VoiceState>("idle");
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [errorCode, setErrorCode] = useState<VoiceErrorCode | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const finalBufferRef = useRef<string>("");

  const isSupported = Boolean(getSpeechRecognitionCtor());

  const clearTimer = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const cleanupInstance = useCallback(() => {
    clearTimer();
    if (recognitionRef.current) {
      recognitionRef.current.onstart = null;
      recognitionRef.current.onresult = null;
      recognitionRef.current.onerror = null;
      recognitionRef.current.onend = null;
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore abort errors
      }
      recognitionRef.current = null;
    }
  }, [clearTimer]);

  useEffect(() => cleanupInstance, [cleanupInstance]);

  const stop = useCallback(() => {
    clearTimer();
    if (recognitionRef.current) {
      setState("processing");
      try {
        recognitionRef.current.stop();
      } catch {
        setState(finalBufferRef.current.trim() ? "success" : "idle");
      }
    }
  }, [clearTimer]);

  const reset = useCallback(() => {
    cleanupInstance();
    finalBufferRef.current = "";
    setTranscript("");
    setInterimTranscript("");
    setErrorCode(null);
    setState("idle");
  }, [cleanupInstance]);

  const start = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setErrorCode("unsupported");
      setState("error");
      return;
    }

    cleanupInstance();
    finalBufferRef.current = "";
    setTranscript("");
    setInterimTranscript("");
    setErrorCode(null);

    const rec = new Ctor();
    rec.lang = language;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      setState("listening");
    };

    rec.onresult = (event) => {
      let finalChunk = "";
      let interimChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const text = result[0]?.transcript ?? "";
        if (result.isFinal) {
          finalChunk += text + " ";
        } else {
          interimChunk += text;
        }
      }
      if (finalChunk) {
        finalBufferRef.current = (finalBufferRef.current + " " + finalChunk).trim();
        setTranscript(finalBufferRef.current);
      }
      setInterimTranscript(interimChunk.trim());
    };

    rec.onerror = (event) => {
      clearTimer();
      const mapped = mapRecognitionError(event.error);
      setErrorCode(mapped);
      setState("error");
    };

    rec.onend = () => {
      clearTimer();
      setInterimTranscript("");
      setState((prev) => {
        if (prev === "error") return "error";
        if (finalBufferRef.current.trim()) return "success";
        return prev === "listening" || prev === "processing" ? "error" : "idle";
      });
      if (!finalBufferRef.current.trim()) {
        setErrorCode((prev) => prev ?? "no-speech");
      }
      recognitionRef.current = null;
    };

    recognitionRef.current = rec;
    try {
      setState("listening");
      rec.start();
      timeoutRef.current = window.setTimeout(() => {
        if (recognitionRef.current) {
          try {
            recognitionRef.current.stop();
          } catch {
            // ignore
          }
        }
      }, timeoutMs);
    } catch {
      setErrorCode("service-unavailable");
      setState("error");
      cleanupInstance();
    }
  }, [cleanupInstance, clearTimer, language, timeoutMs]);

  return {
    isSupported,
    state,
    transcript,
    setTranscript,
    interimTranscript,
    errorCode,
    start,
    stop,
    reset,
  };
}
