import { createBrowserRouter, Navigate } from 'react-router'
import { LoginPage } from '../features/auth/LoginPage'
import { SignupPage } from '../features/auth/SignupPage'
import { BookFormPage } from '../features/books/BookFormPage'
import { BooksPage } from '../features/books/BooksPage'
import { DeliveriesPage } from '../features/deliveries/DeliveriesPage'
import { DeliveryFormPage } from '../features/deliveries/DeliveryFormPage'
import { MePage } from '../features/me/MePage'
import { ShopsPage } from '../features/shops/ShopsPage'
import { AppLayout } from './AppLayout'
import { GuestOnly, RequireAuth } from './guards'

/** 화면 주소 목록 */
export const router = createBrowserRouter([
  { path: '/login', element: <GuestOnly><LoginPage /></GuestOnly> },
  { path: '/signup', element: <GuestOnly><SignupPage /></GuestOnly> },
  {
    path: '/',
    element: <RequireAuth><AppLayout /></RequireAuth>,
    children: [
      { index: true, element: <Navigate to="/books" replace /> },
      { path: 'books', element: <BooksPage /> },
      { path: 'books/new', element: <BookFormPage /> },
      { path: 'deliveries', element: <DeliveriesPage /> },
      { path: 'deliveries/new', element: <DeliveryFormPage /> },
      { path: 'shops', element: <ShopsPage /> },
      { path: 'me', element: <MePage /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
