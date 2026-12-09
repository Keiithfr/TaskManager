import './styles/variables.css';
import { Routes, Route } from "react-router-dom";
import Login from './Pages/Login/Login';
import Signup from './Pages/Signup/Signup';
import Home from './Pages/Home/Home';
import Dashboard from './Pages/Dashboard/Dashboard';
import ProtectedRoute from './protectedroute/ProtectedRoute';
import GuestRoute from './protectedroute/GuestRoute';
import ForgotPassword from './Pages/ForgotPassword/ForgotPassword';
import ResetPassword from './Pages/RestPassword/ResetPassword';
import { SidebarProvider } from './context/SidebarContext';
import EditProfile from './Components/Profile/Profile';
import AppLayout from './Components/AppLayout/AppLayout';
import { SearchProvider } from './context/SearchContext';


function App() {

  return (
    <>

      <SidebarProvider>
        <SearchProvider>




          <Routes>
            <Route element={<GuestRoute />}>
              <Route element={<AppLayout />}>
                <Route path='/' element={<Home />} />
                <Route path='/login' element={<Login />} />
                <Route path='/signup' element={<Signup />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
              </Route>

            </Route>

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path='/dashboard' element={<Dashboard />} />
              </Route>
              <Route path='/edit-profile' element={<EditProfile />} />

            </Route>



            <Route path="/reset-password/:token" element={<ResetPassword />} />




          </Routes>

        </SearchProvider>

      </SidebarProvider>





    </>
  )
}

export default App
