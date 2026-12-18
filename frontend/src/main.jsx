import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#fffdf8',
            color: '#2b352f',
            border: '1px solid #ece2cf',
            borderRadius: '12px',
            fontSize: '14px',
            boxShadow: '0 18px 40px -24px rgba(26,33,29,0.35)',
          },
          success: { iconTheme: { primary: '#276545', secondary: '#eef6f0' } },
          error: { iconTheme: { primary: '#b8431f', secondary: '#fdf3ee' } },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
);
