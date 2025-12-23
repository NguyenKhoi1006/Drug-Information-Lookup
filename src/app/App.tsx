import { useState } from 'react';
import AppRouter from './router';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar/>
      <Header userName="Phương Khôi" userRole="Người dùng học thuật" />

      {/* Main Content */}
      <main className="ml-[260px] pt-[72px]">
        <div className="p-10">
          <AppRouter />
        </div>
      </main>
    </div>
  );
}
