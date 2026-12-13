
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { PublicRouter } from '../publicRoutes'
import { PrivateRoute } from '../privateRoutes'
import { NotFound } from '@/pages';
import { RouteMeta } from '@/seo/routeMeta';

function AppRouter() {

  return (
    <BrowserRouter>
      <RouteMeta />
      <Routes>
        {PublicRouter()}
        {PrivateRoute()}
        <Route path='*' element={<NotFound/>} />
      </Routes>
    </BrowserRouter>
  );
  
}

export {AppRouter}