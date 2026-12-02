import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import Home from './pages/Home'
import Listing from './pages/Listing'
import Categories from './pages/Categories'
import ProductDetail from './pages/ProductDetail'
import Compare from './pages/Compare'
import NotFound from './pages/NotFound'
import { About, AffiliateDisclosure, Contact, Privacy, Terms } from './pages/Static'
import { AuthProvider } from './admin/AuthContext'
import AdminLayout from './admin/AdminLayout'
import Dashboard from './admin/Dashboard'
import AdminProducts from './admin/Products'
import ProductForm from './admin/ProductForm'
import AdminCategories from './admin/Categories'
import Networks from './admin/Networks'
import Settings from './admin/Settings'

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="products" element={<Listing mode="all" />} />
          <Route path="trending" element={<Listing mode="trending" />} />
          <Route path="deals" element={<Listing mode="deals" />} />
          <Route path="todays-picks" element={<Listing mode="picks" />} />
          <Route path="categories" element={<Categories />} />
          <Route path="product/:slug" element={<ProductDetail />} />
          <Route path="compare" element={<Compare />} />
          <Route path="about" element={<About />} />
          <Route path="contact" element={<Contact />} />
          <Route path="privacy-policy" element={<Privacy />} />
          <Route path="terms" element={<Terms />} />
          <Route path="affiliate-disclosure" element={<AffiliateDisclosure />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="products/:id" element={<ProductForm />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="networks" element={<Networks />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </AuthProvider>
  )
}
