# Checkbox

مربع اختيار بعنوان ووصف اختياري، مبني على `<input type="checkbox">` الأصلي بلون `primary`.

- المستهلك يقدّم: `id`، `label`، `description` اختياري، و`checked` و`onChange` (أو `defaultChecked`)، و`name` و`value`.
- الاستعمال الأساسي: صلاحيات الأدمن في نموذج الدعوة وتعديل الأدمن، مجمّعة حسب القسم، لكل صلاحية `value` باسمها في الـ API (مثل `shareholders.create`) و`label` بالعربية.
- للخيارات المتعددة المتساوية. لتشغيل إعداد واحد وإيقافه فورًا استعمل `Switch`.
