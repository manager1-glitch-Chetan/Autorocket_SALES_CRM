import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import PublicPage from './views/PublicPage.jsx';

const slug = new URLSearchParams(location.search).get('p');
createRoot(document.getElementById('root')).render(slug ? <PublicPage slug={slug} /> : <App />);
