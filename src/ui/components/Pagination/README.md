# Pagination

ترقيم صفحات الجدول من `meta` في رد الـ API، مع «عرض 21–40 من 128».

- المستهلك يقدّم: `page` و`lastPage` و`perPage` و`total` (من `meta.current_page` و`meta.last_page` و`meta.per_page` و`meta.total`)، و`onChange(page)`.
- يوضع تحت `DataTable` مباشرة. أخفِه إن كانت `lastPage` = 1.
- في RTL «السابق» على اليمين و«التالي» على اليسار.
