import React, { createElement as h } from 'react';
import { LanguageToggle } from '../LanguageToggle/LanguageToggle.tsx';
import { ThemeToggle } from '../ThemeToggle/ThemeToggle.tsx';
import { USER_AVATAR, USER_NAME, USER_ROLE, USER_TEXT } from '../_styles.ts';


export function Header(props) {
  var crumbs = props.breadcrumb || [];
  return h('header', { className: 'sticky top-0 z-(--z-sticky) flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border bg-surface/88 px-4 py-3 backdrop-blur-md transition-colors sm:flex-nowrap sm:gap-4 sm:px-6 sm:py-4' },
    props.leading || null,
    h('div', { className: 'flex min-w-[9rem] flex-1 flex-col gap-0.5' },
      crumbs.length ? h('nav', { className: 'hidden items-center gap-2 text-xs/5.5 text-text-muted sm:flex', 'aria-label': 'مسار الصفحة' }, crumbs.map(function (c, i) {
        var lastOne = i === crumbs.length - 1;
        return h(React.Fragment, { key: i },
          i > 0 ? h('span', { 'aria-hidden': 'true' }, props.crumbSeparator || '‹') : null,
          lastOne ? h('span', { 'aria-current': 'page' }, c.label) : !c.href ? h('span', null, c.label) : h('a', { href: c.href, className: 'text-text-muted no-underline hover:text-primary-text hover:underline' }, c.label));
      })) : null,
      h('h1', { className: 'm-0 truncate text-lg/7 font-semibold text-heading sm:text-2xl/8' }, props.title)),
    h('div', { className: 'ms-auto flex shrink-0 flex-wrap items-center justify-end gap-2 sm:flex-nowrap sm:gap-3' },
      props.actions || null,
      props.showLanguageToggle === false ? null : h(LanguageToggle),
      props.showThemeToggle === false ? null : h(ThemeToggle, { value: props.theme, onChange: props.onThemeChange }),
      props.userMenu ? props.userMenu : props.userName ? h('div', { className: 'flex items-center gap-2' },
        h('span', { className: USER_AVATAR, 'aria-hidden': 'true' }, props.userName.trim().charAt(0)),
        h('span', { className: USER_TEXT + ' max-sm:hidden' },
          h('span', { className: USER_NAME }, props.userName),
          props.userRole ? h('span', { className: USER_ROLE }, props.userRole) : null)) : null));
}
