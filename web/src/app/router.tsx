import { createBrowserRouter, Navigate } from 'react-router'
import { LoginPage } from '../features/auth/LoginPage'
import { SignupPage } from '../features/auth/SignupPage'
import { BookFormPage } from '../features/books/BookFormPage'
import { BooksPage } from '../features/books/BooksPage'
import { BringPage } from '../features/fairs/BringPage'
import { NewFairPage } from '../features/fairs/FairForm'
import { FairPage } from '../features/fairs/FairPage'
import { FairsPage } from '../features/fairs/FairsPage'
import { SellPage } from '../features/fairs/SellPage'
import { GoodsFormPage } from '../features/goods/GoodsFormPage'
import { GoodsPage } from '../features/goods/GoodsPage'
import { DeliveriesPage } from '../features/deliveries/DeliveriesPage'
import { DeliveryFormPage } from '../features/deliveries/DeliveryFormPage'
import { MePage } from '../features/me/MePage'
import { ShopsPage } from '../features/shops/ShopsPage'
import { TeamPage } from '../features/teams/TeamPage'
import { TeamsPage } from '../features/teams/TeamsPage'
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
      { path: 'books/:bookId/edit', element: <BookFormPage /> },
      { path: 'goods', element: <GoodsPage /> },
      { path: 'goods/new', element: <GoodsFormPage /> },
      { path: 'goods/:goodsId/edit', element: <GoodsFormPage /> },
      { path: 'deliveries', element: <DeliveriesPage /> },
      { path: 'deliveries/new', element: <DeliveryFormPage /> },
      { path: 'deliveries/:deliveryId/edit', element: <DeliveryFormPage /> },
      { path: 'shops', element: <ShopsPage /> },
      { path: 'fairs', element: <FairsPage /> },
      { path: 'fairs/new', element: <NewFairPage /> },
      { path: 'fairs/:fairId', element: <FairPage /> },
      { path: 'fairs/:fairId/bring', element: <BringPage /> },
      { path: 'fairs/:fairId/sell', element: <SellPage /> },
      { path: 'teams', element: <TeamsPage /> },
      { path: 'teams/:teamId', element: <TeamPage /> },
      { path: 'me', element: <MePage /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
