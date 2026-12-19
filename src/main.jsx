import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import './logo.css';
import './nav.css';
import './responsive.css';
import App from './App.jsx';
import { hideBrandLoaderWhenReady } from './brandLoader.js';

createRoot(document.getElementById('root')).render(
  <React.StrictMode><App /></React.StrictMode>,
);

hideBrandLoaderWhenReady();
