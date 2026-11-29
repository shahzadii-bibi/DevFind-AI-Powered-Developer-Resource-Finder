import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes } from 'react-router';
import App from './App.jsx';
import AdminPage from './pages/AdminPage.jsx';
import ChatPage from './pages/ChatPage.jsx';
import DirectoryPage from './pages/DirectoryPage.jsx';
import ResourcePage from './pages/ResourcePage.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <Routes>
      <Route element={<App />}>
        <Route index element={<DirectoryPage />} />
        <Route path="chat" element={<ChatPage />} />
        <Route path="admin" element={<AdminPage />} />
        <Route path="categories/:category" element={<DirectoryPage />} />
        <Route path="resources/:id" element={<ResourcePage />} />
        <Route path="*" element={
          <main className="mx-auto max-w-7xl px-5 py-12 sm:px-9">
            <h1 className="mb-4 text-3xl font-semibold">Page not found</h1>
            <Link className="text-brand underline" to="/">Browse the directory</Link>
          </main>
        } />
      </Route>
    </Routes>
  </BrowserRouter>,
);
