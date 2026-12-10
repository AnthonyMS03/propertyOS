import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import TenantPortal from './TenantPortal';
import PaymentSuccess from './PaymentSuccess';
import './index.css';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<TenantPortal />} />
        <Route path="/success" element={<PaymentSuccess />} />
        <Route path="/cancel" element={<div className="p-8 text-center">Payment canceled.</div>} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
