"use client";

import { MaxIcon, TelegramIcon } from "@/assets/icons";
import { submitLead } from "@/lib/submitLead";
import Image from "next/image";
import React, { useId, useState } from "react";
import { SuccessMessage } from "../common/SuccessMessage";
import { type Messenger, useContacts } from "../providers/ContactsProvider";
import { AppButton, Checkbox, Input } from "../ui";

/** Messenger tiles the catalog form offers, in the design's order */
const CATALOG_MESSENGERS: { id: Messenger; label: string; icon: React.ReactNode }[] = [
  { id: "telegram", label: "Telegram", icon: <TelegramIcon width={60} height={46} /> },
  { id: "max", label: "MAX", icon: <MaxIcon width={60} height={46} /> },
];

const COPY = {
  callback: {
    title: "БЫСТРО ПЕРЕЗВОНИМ",
    subtitle: "Заполните форму ниже",
    buttonLabel: "ЖДУ ЗВОНКА",
  },
  catalog: {
    title: "Выберите куда прислать каталог?",
    subtitle: "",
    buttonLabel: "ЖДУ КАТАЛОГ",
  },
};

interface CallbackFormProps {
  /** "catalog": the catalog request, the messenger choice comes first */
  variant?: keyof typeof COPY;
  title?: string;
  subtitle?: string;
  buttonLabel?: string;
  onSuccess?: () => void;
  titleClassName?: string;
  sourcePage?: string;
}

export const CallbackForm: React.FC<CallbackFormProps> = ({
  variant = "callback",
  title: titleProp,
  subtitle = COPY[variant].subtitle,
  buttonLabel = COPY[variant].buttonLabel,
  onSuccess,
  titleClassName = "",
  sourcePage,
}) => {
  const isCatalog = variant === "catalog";
  const titleId = useId();
  const { catalogBots } = useContacts();
  // Catalog forms offer the messengers whose bot is set in settings.json
  const messengers = isCatalog
    ? CATALOG_MESSENGERS.filter(({ id }) => catalogBots[id])
    : [];
  // With no bot there is nothing to choose: the manager sends the catalog
  const title =
    titleProp ??
    (isCatalog && messengers.length === 0
      ? "Чтобы получить каталог, заполните форму"
      : COPY[variant].title);

  const [phone, setPhone] = useState("");
  const [messenger, setMessenger] = useState<Messenger | undefined>(
    messengers.length === 1 ? messengers[0].id : undefined,
  );
  const [agreed, setAgreed] = useState(true);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [phoneError, setPhoneError] = useState("");
  const [messengerError, setMessengerError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const digits = phone.replace(/\D/g, "");
    if (digits.length === 0) {
      setPhoneError("Введите номер телефона");
      return;
    }
    if (digits[0] !== "9") {
      setPhoneError("Первая цифра номера должна быть 9");
      return;
    }
    if (digits.length < 10) {
      setPhoneError("Введите полный номер телефона (10 цифр)");
      return;
    }
    setPhoneError("");
    if (messengers.length > 0 && !messenger) {
      setMessengerError("Выберите, куда прислать каталог");
      return;
    }
    // Open the bot right in the click, before any await, or the browser blocks
    // the pop-up; after "Start" the bot sends the catalog
    if (messenger) {
      window.open(catalogBots[messenger], "_blank", "noopener");
    }
    setIsLoading(true);

    try {
      await submitLead({
        phone,
        formType: isCatalog ? "catalog" : "callback",
        messenger,
        sourcePage,
        formTitle: title,
      });
      setIsSubmitted(true);
      onSuccess?.();
    } catch (error) {
      alert((error as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  if (isSubmitted) {
    return <SuccessMessage catalogIn={messenger} />;
  }

  return (
    <form onSubmit={handleSubmit} className='flex flex-col items-center'>
      {isCatalog && (
        // On mobile the catalog sits above the heading; wider screens show it
        // beside the form. The picture's content is right of centre and has
        // empty space under it, hence the negative margins (margins, not
        // positioning, so the heading still paints over the picture's shadow).
        <Image
          src='/images/catalog.webp'
          alt='Каталог мебели'
          width={642}
          height={611}
          className='md:hidden w-68 max-w-none h-auto -ml-12 -mb-16'
        />
      )}
      <h2
        id={titleId}
        className={`font-bold text-brand-black text-center ${isCatalog ? "text-catalog-title uppercase text-balance mb-4" : `text-xl md:text-2xl ${subtitle ? "mb-2" : "mb-8"}`} ${titleClassName || "max-w-[90%]"}`}
      >
        {title}
      </h2>
      {subtitle && (
        <p className='text-brand-gray text-base mb-8 text-center'>{subtitle}</p>
      )}

      {messengers.length > 0 && (
        // The heading above asks the question
        <fieldset aria-labelledby={titleId} className='mb-4 flex flex-col items-center'>
          <div className='flex gap-7'>
            {messengers.map(({ id, label, icon }) => (
              <label
                key={id}
                className='flex flex-col items-center gap-0.5 text-base text-brand-black cursor-pointer'
              >
                <input
                  type='radio'
                  name='messenger'
                  value={id}
                  checked={messenger === id}
                  onChange={() => {
                    setMessenger(id);
                    setMessengerError("");
                  }}
                  className='peer sr-only'
                />
                {/* The chosen tile is outlined */}
                <span className='flex rounded-lg ring-offset-2 transition-shadow peer-checked:ring-2 peer-checked:ring-brand-black peer-focus-visible:ring-2 peer-focus-visible:ring-brand-black/30'>
                  {icon}
                </span>
                {label}
              </label>
            ))}
          </div>
          {messengerError && (
            <p className='text-red-500 text-xs mt-1.5'>{messengerError}</p>
          )}
        </fieldset>
      )}
      <div className='w-fit mb-4'>
        <Input
          label={isCatalog ? "Укажите номер" : undefined}
          placeholder='Ваш телефон'
          isPhone={true}
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            setPhoneError("");
          }}
          phoneError={phoneError}
        />
      </div>
      <div className='mb-4'>
        <AppButton
          type='submit'
          label={isLoading ? "Отправка..." : buttonLabel}
          size='lg'
          variant='secondary'
        />
      </div>

      <Checkbox
        label='Согласен на обработку персональных данных'
        checked={agreed}
        onChange={(e) => setAgreed(e.target.checked)}
        required
      />
    </form>
  );
};
