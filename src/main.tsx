import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./styles/style.css";
import App from './App.tsx';
import { installChunkReload } from './utils/chunkReload';

installChunkReload();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
