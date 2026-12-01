import { useEffect, useRef, useState } from "preact/hooks";
import attachmentIcon from "../../../assets/components/feedback-form/attachment.svg?url";
import TopicDropdown from "./TopicDropdown";
import { topicIcons, paymentTriggerIcon, topicPresentation } from "./topicPresentation";
import styles from "./FeedbackForm.module.css";

const topicIds = ["payment", "transponder", "road", "cooperation", "other"] as const;
type Topic = (typeof topicIds)[number];
const commonFields = ["name", "email", "phone"] as const;
const topicFields = {
  payment: ["registration", "vehicle", "date"],
  transponder: ["transponderNumber", "transponderOperator", "registration", "date"],
  road: ["roadSection", "date"],
  cooperation: ["organization", "proposalSubject"],
  other: [],
} as const satisfies Record<Topic, readonly string[]>;
type FieldId = (typeof commonFields)[number] | (typeof topicFields)[Topic][number];

const copy = {
  ru: {
    heading: "Форма обратной связи",
    topic: "Тема обращения",
    topics: ["Оплата проезда", "Транспондер", "Вопрос о дороге", "Сотрудничество", "Другое"],
    name: "Имя", namePlaceholder: "Как к вам обращаться",
    email: "Электронная почта", emailPlaceholder: "name@example.ru",
    phone: "Телефон", phonePlaceholder: "+7 (___) ___-__-__",
    registration: "Госномер", registrationPlaceholder: "А 000 АА 000",
    vehicle: "Марка и модель ТС", vehiclePlaceholder: "Например, Kia Rio",
    date: "Дата поездки", datePlaceholder: "дд.мм.гггг",
    message: "Текст обращения",
    transponderNumber: "Номер транспондера", transponderNumberPlaceholder: "Номер на корпусе устройства",
    transponderOperator: "Оператор транспондера", transponderOperatorPlaceholder: "Например, T-pass",
    roadSection: "Участок дороги или километр", roadSectionPlaceholder: "Например, 15-й км, в сторону М-12",
    eventDate: "Дата события",
    organization: "Организация", organizationPlaceholder: "Название компании или СМИ",
    proposalSubject: "Тема предложения", proposalSubjectPlaceholder: "Например, размещение рекламы",
    topicDetails: {
      payment: {
        message: "Опишите вопрос об оплате: дату поездки, участок дороги и что произошло.",
        attachment: "Чек об оплате",
      },
      transponder: {
        message: "Расскажите о проблеме с транспондером: когда и на каком участке она возникла.",
        attachment: "Фото или чек",
      },
      road: {
        message: "Опишите ситуацию на дороге. Укажите место, направление движения и время события.",
        attachment: "Фото с дороги",
      },
      cooperation: {
        message: "Расскажите о вашем предложении, формате сотрудничества и желаемых сроках.",
        attachment: "Предложение или презентация",
      },
      other: {
        message: "Расскажите о вашем вопросе и о том, чем мы можем помочь.",
        attachment: "Фото или документ",
      },
    },
    attach: "Прикрепить файл",
    removeFile: "Убрать файл", consent: "Я согласен с условиями обработки персональных данных",
    submit: "Отправить обращение",
    required: "* Обязательные поля.",
    unavailable: "Отправка обращений пока не подключена. Ваши данные не были отправлены.",
    whitespace: "Введите текст, а не только пробелы.",
  },
  en: {
    heading: "Feedback form",
    topic: "Enquiry topic",
    topics: ["Toll payment", "Transponder", "Road enquiry", "Cooperation", "Other"],
    name: "Name", namePlaceholder: "How should we address you?",
    email: "Email", emailPlaceholder: "name@example.com",
    phone: "Phone number", phonePlaceholder: "+7 (___) ___-__-__",
    registration: "Vehicle registration", registrationPlaceholder: "A 000 AA 000",
    vehicle: "Vehicle make and model", vehiclePlaceholder: "For example, Kia Rio",
    date: "Journey date", datePlaceholder: "dd.mm.yyyy",
    message: "Your message",
    transponderNumber: "Transponder number", transponderNumberPlaceholder: "The number printed on the device",
    transponderOperator: "Transponder operator", transponderOperatorPlaceholder: "For example, T-pass",
    roadSection: "Road section or kilometre", roadSectionPlaceholder: "For example, km 15, towards M-12",
    eventDate: "Event date",
    organization: "Organisation", organizationPlaceholder: "Company or media outlet name",
    proposalSubject: "Proposal subject", proposalSubjectPlaceholder: "For example, advertising placement",
    topicDetails: {
      payment: {
        message: "Describe your payment enquiry: the journey date, road section and what happened.",
        attachment: "Payment receipt",
      },
      transponder: {
        message: "Describe the transponder issue, including when and on which road section it occurred.",
        attachment: "Device photo or receipt",
      },
      road: {
        message: "Describe the road issue, including the location, direction of travel and time of the event.",
        attachment: "Road photo",
      },
      cooperation: {
        message: "Tell us about your proposal, the type of cooperation and your preferred timeline.",
        attachment: "Proposal or presentation",
      },
      other: {
        message: "Tell us about your question and how we can help.",
        attachment: "Photo or document",
      },
    },
    attach: "Attach a file",
    removeFile: "Remove file", consent: "I agree to the terms of personal data processing",
    submit: "Send enquiry",
    required: "* Required fields.",
    unavailable: "Enquiry submission is not connected yet. Your data has not been sent.",
    whitespace: "Enter text, not just spaces.",
  },
};

export default function FeedbackForm({ locale = "ru" }: { locale?: "ru" | "en" }) {
  const text = copy[locale];
  const presentation = topicPresentation[locale];
  const [topic, setTopic] = useState<Topic>("payment");
  const [values, setValues] = useState<Partial<Record<FieldId, string>>>({});
  const details = text.topicDetails[topic];
  const visibleFields: readonly FieldId[] = [...commonFields, ...topicFields[topic]];
  const [file, setFile] = useState<File | null>(null);
  const [ready, setReady] = useState(false);
  const [consent, setConsent] = useState(false);
  const [submissionNotice, setSubmissionNotice] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const prefix = `feedback-${locale}-contacts`;

  useEffect(() => { setReady(true); }, []);

  const clearNotice = () => setSubmissionNotice(false);
  const onInput = (event: Event) => {
    clearNotice();
    const input = event.target;
    if (input instanceof HTMLInputElement && visibleFields.includes(input.name as FieldId)) {
      const name = input.name as FieldId;
      const value = input.value;
      // Keep drafts in component memory when a topic-specific field is unmounted.
      setValues(previous => ({ ...previous, [name]: value }));
    }
    if ((input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)
      && (input.name === "name" || input.name === "message")) {
      input.setCustomValidity(input.value && !input.value.trim() ? text.whitespace : "");
    }
  };
  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!ready || !consent) return;
    // Frontend only: never submit form values or attachments without an API.
    const form = event.currentTarget as HTMLFormElement;
    if (form.reportValidity()) setSubmissionNotice(true);
  };
  const chooseFile = (event: Event) => {
    setFile((event.currentTarget as HTMLInputElement).files?.[0] ?? null);
    clearNotice();
  };
  const removeFile = () => {
    if (fileRef.current) fileRef.current.value = "";
    setFile(null);
    clearNotice();
  };
  const fieldDefinitions: Record<FieldId, {
    label: string; placeholder: string; type: string; autoComplete: string; required?: boolean;
  }> = {
    name: { label: text.name, placeholder: text.namePlaceholder, type: "text", autoComplete: "name", required: true },
    email: { label: text.email, placeholder: text.emailPlaceholder, type: "email", autoComplete: "email", required: true },
    phone: { label: text.phone, placeholder: text.phonePlaceholder, type: "tel", autoComplete: "tel" },
    registration: { label: text.registration, placeholder: text.registrationPlaceholder, type: "text", autoComplete: "off" },
    vehicle: { label: text.vehicle, placeholder: text.vehiclePlaceholder, type: "text", autoComplete: "off" },
    date: { label: topic === "road" ? text.eventDate : text.date, placeholder: text.datePlaceholder, type: "text", autoComplete: "off" },
    transponderNumber: { label: text.transponderNumber, placeholder: text.transponderNumberPlaceholder, type: "text", autoComplete: "off" },
    transponderOperator: { label: text.transponderOperator, placeholder: text.transponderOperatorPlaceholder, type: "text", autoComplete: "off" },
    roadSection: { label: text.roadSection, placeholder: text.roadSectionPlaceholder, type: "text", autoComplete: "off" },
    organization: { label: text.organization, placeholder: text.organizationPlaceholder, type: "text", autoComplete: "organization" },
    proposalSubject: { label: text.proposalSubject, placeholder: text.proposalSubjectPlaceholder, type: "text", autoComplete: "off" },
  };
  const fields = visibleFields.map(name => ({ name, ...fieldDefinitions[name] }));

  return (
    <section id="feedback-form" class={styles.section} lang={locale} aria-labelledby={`${prefix}-title`}>
      <form class={styles.card} onSubmit={submit} onInput={onInput} data-feedback-form>
        <div class={styles.heading}>
          <h2 id={`${prefix}-title`}>{text.heading}</h2>
        </div>
        <div class={styles.topicRow}>
          <TopicDropdown id={`${prefix}-topic`} label={text.topic} value={topic} disabled={!ready}
            options={topicIds.map((id, index) => ({
              value: id, label: text.topics[index], description: presentation[id].description,
              icon: topicIcons[id], triggerIcon: id === "payment" ? paymentTriggerIcon : undefined,
            }))}
            onChange={(value) => { setTopic(value as Topic); clearNotice(); }} />
          <div class={styles.topicInformation} aria-live="polite">
            <p class={styles.informationLabel}>{locale === "ru" ? "Информация" : "Information"}</p>
            <div class={styles.topicAdvice}>
              <div class={styles.adviceContent}>
                <p>{presentation[topic].hint}</p>
                <p class={styles.required}>{text.required}</p>
              </div>
              {/* Hidden copies keep the panel height stable across all topics. */}
              {topicIds.map(id => (
                <div class={`${styles.adviceContent} ${styles.sizingCopy}`} aria-hidden="true" key={id}>
                  <p>{presentation[id].hint}</p>
                  <p class={styles.required}>{text.required}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div class={styles.fields}>
          <div class={styles.inputGrid}>
            {fields.map(field => (
              <label class={styles.field} key={field.name}>
                <span>{field.label}{field.required && <span aria-hidden="true"> *</span>}</span>
                <input name={field.name} type={field.type} placeholder={field.placeholder}
                  autoComplete={field.autoComplete} required={field.required} value={values[field.name] ?? ""} />
              </label>
            ))}
          </div>

          <div class={styles.messageGroup}>
            <label class={styles.field}>
              <span>{text.message} <span aria-hidden="true">*</span></span>
              <textarea name="message" placeholder={details.message} required rows={4} />
            </label>

            <div class={styles.uploadField}>
              <span class={styles.uploadHeading} id={`${prefix}-attachment-label`}>{text.attach}</span>
              <div class={styles.upload} data-has-file={file ? true : undefined}>
                <input class={styles.fileInput} id={`${prefix}-file`} type="file" name="attachment"
                  aria-labelledby={`${prefix}-attachment-label`}
                  aria-describedby={`${prefix}-file-hint`} ref={fileRef} onChange={chooseFile} />
                <label class={styles.uploadLabel} htmlFor={`${prefix}-file`}>
                  <span class={styles.attachmentIcon}><img src={attachmentIcon}
                    width="40" height="39.5512" alt="" /></span>
                  <span class={styles.fileText}>
                    <span class={styles.fileHint} id={`${prefix}-file-hint`} aria-live="polite" title={file?.name}>{file?.name ?? details.attachment}</span>
                  </span>
                </label>
                {file && <button class={styles.removeFile} type="button" onClick={removeFile}>{text.removeFile}</button>}
              </div>
            </div>
          </div>

          <label class={styles.consent}>
            <input type="checkbox" name="consent" required checked={consent}
              onChange={event => { setConsent(event.currentTarget.checked); clearNotice(); }} />
            <span>{text.consent}</span>
          </label>

          <button class={styles.submit} type="submit" disabled={!ready || !consent}>{text.submit}</button>
          {submissionNotice && <p class={styles.notice} role="status">{text.unavailable}</p>}
          <noscript><p class={styles.required}>{text.unavailable}</p></noscript>
        </div>
      </form>
    </section>
  );
}
