import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import GazeControls from './components/GazeControls';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <GazeControls />
  </StrictMode>,
);
