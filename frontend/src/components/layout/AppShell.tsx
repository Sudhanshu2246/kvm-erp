import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { SCHOOL_NAME } from '@/utils/constants';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

export function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="kvm-app" data-side={collapsed ? 'rail' : 'full'}>
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
      />
      <div className="flex min-w-0 flex-col">
        <Header onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 pt-6 pb-10">
          <Outlet />
        </main>
        <footer className="border-t border-[var(--line-2)] py-4 text-center text-xs text-[var(--desk-muted)] [text-shadow:var(--desk-emboss)]">
          © {new Date().getFullYear()} {SCHOOL_NAME}. All rights reserved.
        </footer>
      </div>
    </div>
  );
}
