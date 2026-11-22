import React, { createElement as h } from 'react';
import { ThemeToggle } from '../ThemeToggle/ThemeToggle.tsx';


export function Header(props) {
  var crumbs = props.breadcrumb || [];
  return h('header', { className: 'rl-header' },
    h('div', { className: 'rl-header-main' },
      crumbs.length ? h('nav', { className: 'rl-crumbs', 'aria-label': 'مسار الصفحة' }, crumbs.map(function (c, i) {
        var lastOne = i === crumbs.length - 1;
        return h(React.Fragment, { key: i },
          i > 0 ? h('span', { className: 'rl-crumb-sep', 'aria-hidden': 'true' }, props.crumbSeparator || '‹') : null,
          lastOne ? h('span', { 'aria-current': 'page' }, c.label) : h('a', { href: c.href || '#', className: 'rl-crumb-link' }, c.label));
      })) : null,
      h('h1', { className: 'rl-header-title' }, props.title)),
    h('div', { className: 'rl-header-side' },
      props.actions || null,
      props.showThemeToggle === false ? null : h(ThemeToggle, { value: props.theme, onChange: props.onThemeChange }),
      props.userMenu ? props.userMenu : props.userName ? h('div', { className: 'rl-user' },
        h('span', { className: 'rl-user-avatar', 'aria-hidden': 'true' }, props.userName.trim().charAt(0)),
        h('span', { className: 'rl-user-text' },
          h('span', { className: 'rl-user-name' }, props.userName),
          props.userRole ? h('span', { className: 'rl-user-role' }, props.userRole) : null)) : null));
}
