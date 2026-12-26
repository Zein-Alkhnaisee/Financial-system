import { configure } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import './i18n/index.ts';

// المهلة الافتراضية (ثانية) لا تكفي حين تعمل كل الاختبارات معًا
configure({ asyncUtilTimeout: 4000 });
