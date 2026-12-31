import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import './v4.css';
import './v6.css';
import './v8.css';
import './v9.css';
import './v10.css';
import './v11.css';
import './loader.css';
import './v12.css';
import './v13.css';
import './cursor.css';
import './editorial.css';
import { initAnalytics } from './analytics.js';

initAnalytics();
createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
