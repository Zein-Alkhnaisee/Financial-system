# PhoneInput

حقل رقم هاتف برمز الدولة، اتجاهه `ltr` دائمًا، للمساهمين ودعوات الأدمن.

- المستهلك يقدّم: `id`، `label`، `countryCode` و`onCountryChange` (أو `defaultCountryCode`، والافتراضي `+963`)، و`value` و`onChange` للرقم المحلي، و`hint` أو `error`.
- التحقق وتحويل الرقم إلى صيغة E.164 (`+963944123456`) عند المستهلك عبر libphonenumber-js قبل الإرسال.
- `countries` اختياري لتغيير قائمة الدول.
