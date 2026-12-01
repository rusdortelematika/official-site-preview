import payment from "../../../assets/components/contact-topics/payment.svg?url";
import paymentTrigger from "../../../assets/components/contact-topics/payment-trigger.svg?url";
import transponder from "../../../assets/components/contact-topics/transponder.svg?url";
import road from "../../../assets/components/contact-topics/road.svg?url";
import cooperation from "../../../assets/components/contact-topics/cooperation.svg?url";
import other from "../../../assets/components/contact-topics/other.svg?url";

export const topicIcons = { payment, transponder, road, cooperation, other };
export const paymentTriggerIcon = paymentTrigger;
export const topicPresentation = {
  ru: {
    payment: {
      description: "Начисления, списания и подтверждение оплаты",
      hint: "Укажите госномер и дату поездки. Прикрепите чек, если есть.",
    },
    transponder: {
      description: "Работа устройства и списания за поездку",
      hint: "Укажите номер транспондера, оператора и дату поездки.",
    },
    road: {
      description: "Состояние дороги, движение и происшествия",
      hint: "Укажите место, направление и дату события. Добавьте фото.",
    },
    cooperation: {
      description: "Предложения, реклама и запросы от СМИ",
      hint: "Укажите организацию, суть предложения и желаемые сроки.",
    },
    other: {
      description: "Любой другой вопрос о нашей работе",
      hint: "Опишите ваш вопрос. Ответим на электронную почту.",
    },
  },
  en: {
    payment: {
      description: "Charges, deductions and payment confirmation",
      hint: "Add your vehicle registration, journey date and receipt.",
    },
    transponder: {
      description: "Device operation and journey charges",
      hint: "Add the device number, operator and journey date.",
    },
    road: {
      description: "Road conditions, traffic and incidents",
      hint: "Add the location, direction, event date and a photo.",
    },
    cooperation: {
      description: "Proposals, advertising and media enquiries",
      hint: "Add your organisation, proposal and preferred dates.",
    },
    other: {
      description: "Any other question about our work",
      hint: "Describe your question. We will reply by email.",
    },
  },
} as const;
