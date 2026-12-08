import React from 'react';
import { createRoot } from 'react-dom/client';
import SoftwareApp from './SoftwareApp.jsx';
import './styles/global.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <SoftwareApp />
  </React.StrictMode>
);
