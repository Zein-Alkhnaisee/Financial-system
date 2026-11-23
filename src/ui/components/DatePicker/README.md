# DatePicker

حقل تاريخ مبني على `<input type="date">` الأصلي، بنفس شكل `TextField`، واتجاهه `ltr`.

- المستهلك يقدّم: `id`، `label`، و`value` بصيغة `YYYY-MM-DD`، و`min` و`max` اختياريين، و`hint` أو `error`.
- يُرسَل للـ API بنفس الصيغة `YYYY-MM-DD`. التحويل إلى UTC عند الحفظ مسؤولية طبقة الـ API.
- مثال: `joined_at` في نموذج إضافة مساهم، مع `max` = اليوم.
