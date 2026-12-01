import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";

import { VoiceCapturePanel } from "../../components/Voice/VoiceCapturePanel";
import { useApp } from "../../context/AppContext";
import { useToast } from "../../context/ToastContext";
import { useOnlineStatus } from "../../hooks/useOnlineStatus";
import { api } from "../../services/api";

export function JobPostPage() {
  const { id } = useParams();
  const editingJobId = id ? Number(id) : null;
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get("mode") === "manual" || editingJobId ? "manual" : "voice";

  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { profile, config, language } = useApp();
  const { showToast } = useToast();
  const isOnline = useOnlineStatus();

  const [mode, setMode] = useState<"voice" | "manual">(initialMode);
  const [missingFields, setMissingFields] = useState<string[]>([]);
  const [parsing, setParsing] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("construction");
  const [description, setDescription] = useState("");
  const [employerName, setEmployerName] = useState(
    profile?.employer_profile?.business_name || profile?.user.name || ""
  );
  const [city, setCity] = useState(profile?.user.city || "Pune");
  const [locality, setLocality] = useState("");
  const [wageAmount, setWageAmount] = useState("");
  const [wageFrequency, setWageFrequency] = useState<"daily" | "monthly" | "hourly">("daily");
  const [vacancies, setVacancies] = useState("1");
  const [skillsRequired, setSkillsRequired] = useState("");
  const [experienceRequired, setExperienceRequired] = useState("");
  const [workStartTime, setWorkStartTime] = useState("");
  const [workEndTime, setWorkEndTime] = useState("");
  const [employmentType, setEmploymentType] = useState<"daily" | "temporary" | "permanent">("daily");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [contactInfo, setContactInfo] = useState(profile?.user.phone || "");

  const existingJobQuery = useQuery({
    queryKey: ["job", editingJobId],
    queryFn: () => api.getJob(editingJobId!),
    enabled: Boolean(editingJobId),
  });

  useEffect(() => {
    const j = existingJobQuery.data;
    if (!j) return;
    setTitle(j.title);
    setCategory(j.category);
    setDescription(j.description);
    setEmployerName(j.employer_name);
    setCity(j.city);
    setLocality(j.locality || "");
    setWageAmount(String(j.wage_amount));
    setWageFrequency(j.wage_frequency);
    setVacancies(String(j.vacancies));
    setSkillsRequired(j.skills_required || "");
    setExperienceRequired(j.experience_required || "");
    setWorkStartTime(j.work_start_time || "");
    setWorkEndTime(j.work_end_time || "");
    setEmploymentType(j.employment_type);
    setStartDate(j.start_date || "");
    setContactInfo(j.contact_info || "");
  }, [existingJobQuery.data]);

  const handleVoiceParse = async (spokenText: string) => {
    setParsing(true);
    try {
      const res = await api.parseVoiceJob(spokenText, language);
      const ex = res.extracted;
      if (ex.title) setTitle(String(ex.title));
      if (ex.category) setCategory(String(ex.category));
      if (ex.city) setCity(String(ex.city));
      if (ex.wage_amount) setWageAmount(String(ex.wage_amount));
      if (ex.wage_frequency) setWageFrequency(ex.wage_frequency);
      if (ex.vacancies) setVacancies(String(ex.vacancies));
      if (ex.work_start_time) setWorkStartTime(String(ex.work_start_time));
      if (ex.work_end_time) setWorkEndTime(String(ex.work_end_time));
      if (ex.employment_type) setEmploymentType(ex.employment_type);
      if (ex.start_date) setStartDate(String(ex.start_date));
      if (Array.isArray(ex.skills_required) && ex.skills_required.length > 0) {
        setSkillsRequired(ex.skills_required.join(", "));
      }
      setDescription(String(ex.description || spokenText));
      setMissingFields(res.missing_fields || []);
      setMode("manual");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not parse voice input", "error");
    } finally {
      setParsing(false);
    }
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        title: title.trim(),
        category,
        description: description.trim() || `${title.trim()} in ${city}`,
        employer_name: employerName.trim() || undefined,
        city,
        locality: locality.trim() || undefined,
        wage_amount: Number(wageAmount),
        wage_frequency: wageFrequency,
        employment_type: employmentType,
        vacancies: Number(vacancies) || 1,
        skills_required: skillsRequired.trim(),
        experience_required: experienceRequired.trim() || undefined,
        start_date: startDate || undefined,
        work_start_time: workStartTime.trim() || undefined,
        work_end_time: workEndTime.trim() || undefined,
        contact_info: contactInfo.trim() || undefined,
      };
      return editingJobId
        ? api.updateJob(editingJobId, payload)
        : api.createJob(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employer-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["employer-jobs"] });
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      showToast(editingJobId ? "Job updated!" : "Job published!", "success");
      navigate("/employer/jobs");
    },
    onError: (err: Error) => showToast(err.message, "error"),
  });

  const isMissing = (field: string) => missingFields.includes(field);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-brand-muted"
        >
          <ArrowLeft className="w-4 h-4" /> {t("onboarding.back")}
        </button>

        {!editingJobId && (
          <div className="inline-flex rounded-xl bg-white border border-brand-border p-1">
            <button
              type="button"
              onClick={() => setMode("voice")}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-bold ${
                mode === "voice" ? "bg-brand-primary text-white" : "text-brand-muted"
              }`}
            >
              Voice
            </button>
            <button
              type="button"
              onClick={() => setMode("manual")}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-bold ${
                mode === "manual" ? "bg-brand-primary text-white" : "text-brand-muted"
              }`}
            >
              Form
            </button>
          </div>
        )}
      </div>

      {mode === "voice" && !editingJobId && (
        <section className="rounded-3xl bg-white border border-brand-border p-5 shadow-sm space-y-3">
          <h1 className="text-xl font-extrabold text-brand-text text-center">
            {t("employer.voicePromptTitle")}
          </h1>
          <p className="text-xs text-brand-muted text-center">
            {t("employer.voicePromptExample")}
          </p>
          <VoiceCapturePanel
            actionLabel={t("voice.fillFormBtn")}
            placeholder={t("employer.voicePromptExample")}
            sampleQueries={[
              "मुझे पुणे में तीन मजदूर चाहिए। रोज 800 रुपये दूंगा। सुबह 9 बजे से शाम 6 बजे तक काम है।",
              "मला शिरपूरमध्ये २ इलेक्ट्रिशियन पाहिजेत. रोज १००० रुपये देईन.",
            ]}
            onSubmitText={handleVoiceParse}
            isSubmitting={parsing}
          />
        </section>
      )}

      {(mode === "manual" || editingJobId) && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="rounded-3xl bg-white border border-brand-border p-5 shadow-sm space-y-4"
        >
          <h1 className="text-xl font-extrabold text-brand-text">
            {editingJobId ? t("employer.edit") : t("employer.reviewExtracted")}
          </h1>

          {missingFields.length > 0 && (
            <div
              role="alert"
              className="rounded-2xl bg-brand-amberSoft border border-amber-300 p-3 text-xs font-semibold text-amber-950 flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-brand-amber shrink-0" aria-hidden="true" />
              <span>{t("employer.missingHighlight")}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label htmlFor="job-title" className="block text-sm font-semibold mb-1">
                Job Title *
              </label>
              <input
                id="job-title"
                required
                minLength={2}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Construction Worker"
                className={`w-full min-h-[48px] rounded-xl border px-3 bg-brand-bg ${
                  isMissing("title") && !title ? "border-brand-amber ring-2 ring-amber-200" : "border-brand-border"
                }`}
              />
            </div>

            <div>
              <label htmlFor="job-category" className="block text-sm font-semibold mb-1">
                {t("worker.category")} *
              </label>
              <select
                id="job-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[48px] rounded-xl border border-brand-border px-3 bg-brand-bg"
              >
                {(config?.categories || []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {t(`categories.${c.id}`, c.label)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="job-city" className="block text-sm font-semibold mb-1">
                {t("worker.locationLabel")} *
              </label>
              <select
                id="job-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={`w-full min-h-[48px] rounded-xl border px-3 bg-brand-bg ${
                  isMissing("city") && !city ? "border-brand-amber ring-2 ring-amber-200" : "border-brand-border"
                }`}
              >
                {(config?.cities || [{ name: "Pune" }]).map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="job-locality" className="block text-sm font-semibold mb-1">
                Locality / Area
              </label>
              <input
                id="job-locality"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                placeholder="e.g. Shivajinagar"
                className="w-full min-h-[48px] rounded-xl border border-brand-border px-3 bg-brand-bg"
              />
            </div>

            <div>
              <label htmlFor="job-employer" className="block text-sm font-semibold mb-1">
                {t("profile.businessName")}
              </label>
              <input
                id="job-employer"
                value={employerName}
                onChange={(e) => setEmployerName(e.target.value)}
                className="w-full min-h-[48px] rounded-xl border border-brand-border px-3 bg-brand-bg"
              />
            </div>

            <div>
              <label htmlFor="job-wage" className="block text-sm font-semibold mb-1">
                Wage Amount (₹) *
              </label>
              <input
                id="job-wage"
                type="number"
                required
                min={1}
                value={wageAmount}
                onChange={(e) => setWageAmount(e.target.value)}
                placeholder="e.g. 800"
                className={`w-full min-h-[48px] rounded-xl border px-3 bg-brand-bg ${
                  isMissing("wage_amount") && !wageAmount
                    ? "border-brand-amber ring-2 ring-amber-200"
                    : "border-brand-border"
                }`}
              />
            </div>

            <div>
              <label htmlFor="job-freq" className="block text-sm font-semibold mb-1">
                Wage Frequency
              </label>
              <select
                id="job-freq"
                value={wageFrequency}
                onChange={(e) => setWageFrequency(e.target.value as "daily" | "monthly" | "hourly")}
                className="w-full min-h-[48px] rounded-xl border border-brand-border px-3 bg-brand-bg"
              >
                <option value="daily">Daily</option>
                <option value="monthly">Monthly</option>
                <option value="hourly">Hourly</option>
              </select>
            </div>

            <div>
              <label htmlFor="job-vacancies" className="block text-sm font-semibold mb-1">
                Vacancies *
              </label>
              <input
                id="job-vacancies"
                type="number"
                required
                min={1}
                value={vacancies}
                onChange={(e) => setVacancies(e.target.value)}
                className={`w-full min-h-[48px] rounded-xl border px-3 bg-brand-bg ${
                  isMissing("vacancies") && !vacancies
                    ? "border-brand-amber ring-2 ring-amber-200"
                    : "border-brand-border"
                }`}
              />
            </div>

            <div>
              <label htmlFor="job-type" className="block text-sm font-semibold mb-1">
                {t("worker.employmentType")}
              </label>
              <select
                id="job-type"
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value as "daily" | "temporary" | "permanent")}
                className="w-full min-h-[48px] rounded-xl border border-brand-border px-3 bg-brand-bg"
              >
                <option value="daily">{t("empType.daily")}</option>
                <option value="temporary">{t("empType.temporary")}</option>
                <option value="permanent">{t("empType.permanent")}</option>
              </select>
            </div>

            <div>
              <label htmlFor="job-start-time" className="block text-sm font-semibold mb-1">
                Work Start Time
              </label>
              <input
                id="job-start-time"
                value={workStartTime}
                onChange={(e) => setWorkStartTime(e.target.value)}
                placeholder="09:00 AM"
                className="w-full min-h-[48px] rounded-xl border border-brand-border px-3 bg-brand-bg"
              />
            </div>

            <div>
              <label htmlFor="job-end-time" className="block text-sm font-semibold mb-1">
                Work End Time
              </label>
              <input
                id="job-end-time"
                value={workEndTime}
                onChange={(e) => setWorkEndTime(e.target.value)}
                placeholder="06:00 PM"
                className="w-full min-h-[48px] rounded-xl border border-brand-border px-3 bg-brand-bg"
              />
            </div>

            <div>
              <label htmlFor="job-start-date" className="block text-sm font-semibold mb-1">
                {t("worker.startDate")}
              </label>
              <input
                id="job-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full min-h-[48px] rounded-xl border border-brand-border px-3 bg-brand-bg"
              />
            </div>

            <div>
              <label htmlFor="job-contact" className="block text-sm font-semibold mb-1">
                Contact Details (optional)
              </label>
              <input
                id="job-contact"
                value={contactInfo}
                onChange={(e) => setContactInfo(e.target.value)}
                className="w-full min-h-[48px] rounded-xl border border-brand-border px-3 bg-brand-bg"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="job-skills" className="block text-sm font-semibold mb-1">
                Required Skills
              </label>
              <input
                id="job-skills"
                value={skillsRequired}
                onChange={(e) => setSkillsRequired(e.target.value)}
                placeholder="e.g. wiring, helper"
                className="w-full min-h-[48px] rounded-xl border border-brand-border px-3 bg-brand-bg"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="job-desc" className="block text-sm font-semibold mb-1">
                Job Description *
              </label>
              <textarea
                id="job-desc"
                required
                minLength={5}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe work duties, tools, and site landmarks..."
                className="w-full rounded-xl border border-brand-border p-3 bg-brand-bg"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!isOnline || saveMutation.isPending}
            className="w-full min-h-[52px] rounded-2xl bg-brand-primary hover:bg-brand-primaryDark disabled:opacity-50 text-white text-base font-bold"
          >
            {editingJobId ? t("employer.saveChanges") : t("employer.publishJob")}
          </button>
        </form>
      )}
    </div>
  );
}
