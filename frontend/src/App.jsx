import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './Layout';
import Dashboard from './pages/Dashboard';
import Assets from './pages/Assets';
import Users from './pages/Users';
import Upload from './pages/Upload';
import AIQuery from './pages/AIQuery';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/assets" element={<Assets />} />
          <Route path="/users" element={<Users />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/query" element={<AIQuery />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
