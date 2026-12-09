import { createBrowserRouter, Navigate } from 'react-router'
import { LoginPage } from '../features/auth/LoginPage'
import { BookFormPage } from '../features/books/BookFormPage'
import { BookPage } from '../features/books/BookPage'
import { BooksPage } from '../features/books/BooksPage'
import { BringPage } from '../features/fairs/BringPage'
import { NewFairPage } from '../features/fairs/FairForm'
import { FairPage } from '../features/fairs/FairPage'
import { FairsPage } from '../features/fairs/FairsPage'
import { SalesPage } from '../features/fairs/SalesPage'
import { SellPage } from '../features/fairs/SellPage'
import { GoodsFormPage } from '../features/goods/GoodsFormPage'
import { GoodsPage } from '../features/goods/GoodsPage'
import { DeliveriesPage } from '../features/deliveries/DeliveriesPage'
import { DeliveryFormPage } from '../features/deliveries/DeliveryFormPage'
import { DeliveryPage } from '../features/deliveries/DeliveryPage'
import { MePage } from '../features/me/MePage'
import { SettlementFormPage } from '../features/settlements/SettlementFormPage'
import { SettlementsPage } from '../features/settlements/SettlementsPage'
import { ShopPage } from '../features/shops/ShopPage'
import { ShopsPage } from '../features/shops/ShopsPage'
import { InviteAcceptPage } from '../features/teams/InviteAcceptPage'
import { TeamPage } from '../features/teams/TeamPage'
import { TeamsPage } from '../features/teams/TeamsPage'
import { AppLayout } from './AppLayout'
import { GuestOnly, RequireAuth } from './guards'

/** 화면 주소 목록 */
export const router = createBrowserRouter([
  { path: '/login', element: <GuestOnly><LoginPage /></GuestOnly> },
  // 가입은 카카오·구글 첫 로그인으로 해요. 예전 가입 주소로 오면 로그인으로 보내요.
  { path: '/signup', element: <Navigate to="/login" replace /> },
  {
    path: '/',
    element: <RequireAuth><AppLayout /></RequireAuth>,
    children: [
      { index: true, element: <Navigate to="/books" replace /> },
      { path: 'books', element: <BooksPage /> },
      { path: 'books/new', element: <BookFormPage /> },
      { path: 'books/:bookId', element: <BookPage /> },
      { path: 'books/:bookId/edit', element: <BookFormPage /> },
      { path: 'goods', element: <GoodsPage /> },
      { path: 'goods/new', element: <GoodsFormPage /> },
      { path: 'goods/:goodsId/edit', element: <GoodsFormPage /> },
      { path: 'deliveries', element: <DeliveriesPage /> },
      { path: 'deliveries/new', element: <DeliveryFormPage /> },
      { path: 'deliveries/:deliveryId', element: <DeliveryPage /> },
      { path: 'deliveries/:deliveryId/edit', element: <DeliveryFormPage /> },
      { path: 'settlements', element: <SettlementsPage /> },
      { path: 'settlements/new', element: <SettlementFormPage /> },
      { path: 'shops', element: <ShopsPage /> },
      { path: 'shops/:shopId', element: <ShopPage /> },
      { path: 'fairs', element: <FairsPage /> },
      { path: 'fairs/new', element: <NewFairPage /> },
      { path: 'fairs/:fairId', element: <FairPage /> },
      { path: 'fairs/:fairId/bring', element: <BringPage /> },
      { path: 'fairs/:fairId/sell', element: <SellPage /> },
      { path: 'fairs/:fairId/sales', element: <SalesPage /> },
      { path: 'teams', element: <TeamsPage /> },
      { path: 'teams/:teamId', element: <TeamPage /> },
      // 초대 메일의 [초대 수락하기] (?team=팀 ID)
      { path: 'invites/:inviteId', element: <InviteAcceptPage /> },
      { path: 'me', element: <MePage /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])
