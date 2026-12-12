import React from 'react';
import { NavLink } from 'react-router-dom';

/**
 * SharedNav - Unified Tiranga-themed navigation supporting sidebar and horizontal variants
 */
export default function SharedNav({ navItems, variant = 'horizontal' }) {
  if (variant === 'sidebar') {
    return (
      <nav className="flex-1 px-3 py-4 space-y-1.5 scrollbar-thin overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `group relative flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm font-bold transition-all duration-200 ${
                isActive
                  ? 'bg-[#FFFAF1] text-[#1B2440] shadow-md border border-[#E8946F]/45'
                  : 'text-[#FBF4E8]/80 hover:bg-white/10 hover:text-white border border-transparent'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-7 rounded-r-full bg-[#E8946F]" />
                )}
                <span className="flex items-center gap-3">
                  {item.icon && (
                    <item.icon
                      size={18}
                      className={isActive ? 'text-[#3F8F5E]' : 'text-[#F6B89A] group-hover:text-white'}
                    />
                  )}
                  <span>{item.label}</span>
                </span>
                {Boolean(item.badge) && (
                  <span className="rounded-full bg-[#E8946F] text-[#141A30] text-xs font-black px-2.5 py-0.5 glow-saffron">
                    {item.badge}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    );
  }

  return (
    <nav className="flex gap-1 overflow-x-auto">
      {navItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            `flex items-center gap-2 whitespace-nowrap px-4 py-3 text-xs font-bold border-b-2 transition-all ${
              isActive
                ? 'border-[#D96B38] text-[#1B2440] bg-[#D96B38]/10 rounded-t-xl'
                : 'border-transparent text-slate-600 hover:text-[#1B2440] hover:bg-[#2F6F48]/5'
            }`
          }
        >
          {item.icon && <item.icon size={15} />}
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
