import React from "react";
import { Routes, Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";

// Layouts
import MainLayout from "../layouts/MainLayout/MainLayout";
import CustomerLayout from "../layouts/CustomerLayout/CustomerLayout";
import AdminLayout from "../layouts/AdminLayout/AdminLayout";

// Public Pages
import Home from "../pages/Home/Home";
import About from "../pages/About/About";
import Contact from "../pages/Contact/Contact";

// Auth Pages
import Login from "../pages/Auth/Login";
import Register from "../pages/Auth/Register";
import ForgotPassword from "../pages/Auth/ForgotPassword";

// Customer Pages
import Dashboard from "../pages/Customer/Dashboard";
import Policies from "../pages/Customer/Policies";
import SubmitClaim from "../pages/Customer/SubmitClaim";
import ClaimHistory from "../pages/Customer/ClaimHistory";
import Profile from "../pages/Customer/Profile";
import CustomerNotifications from "../pages/Customer/Notifications";
import ClaimTracker from "../pages/Customer/ClaimTracker";
import Receipts from "../pages/Customer/Receipts";

// Admin Pages
import AdminDashboard from "../pages/Admin/Dashboard";
import Customers from "../pages/Admin/Customers";
import AdminPolicies from "../pages/Admin/Policies";
import Claims from "../pages/Admin/Claims";
import Reports from "../pages/Admin/Reports";
import Settings from "../pages/Admin/Settings";
import KycManagement from "../pages/Admin/KycManagement";
import AdminNotifications from "../pages/Admin/Notifications";
import ReceiptsManagement from "../pages/Admin/ReceiptsManagement";


import FraudDetection from "../pages/FraudDetection";
import CustomerTracking from "../pages/CustomerTracking";
function AppRoutes() {
  return (
    <Routes>

      {/* Public Routes */}

      <Route
        path="/"
        element={
          <MainLayout>
            <Home />
          </MainLayout>
        }
      />

      <Route
        path="/about"
        element={
          <MainLayout>
            <About />
          </MainLayout>
        }
      />

      <Route
        path="/contact"
        element={
          <MainLayout>
            <Contact />
          </MainLayout>
        }
      />

      {/* Authentication */}

      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
     <Route
  path="/fraud"
  element={
    <MainLayout>
      <FraudDetection />
    </MainLayout>
  }
/>


<Route
  path="/tracking"
  element={
    <MainLayout>
      <CustomerTracking />
    </MainLayout>
  }
/>


<Route
  path="/reports"
  element={
    <MainLayout>
      <Reports />
    </MainLayout>
  }
/>

      {/* Customer Routes */}

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute requiredRole="Customer">
            <CustomerLayout>
              <Dashboard />
            </CustomerLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/policies"
        element={
          <ProtectedRoute requiredRole="Customer">
            <CustomerLayout>
              <Policies />
            </CustomerLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/submit-claim"
        element={
          <ProtectedRoute requiredRole="Customer">
            <CustomerLayout>
              <SubmitClaim />
            </CustomerLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/claim-history"
        element={
          <ProtectedRoute requiredRole="Customer">
            <CustomerLayout>
              <ClaimHistory />
            </CustomerLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoute requiredRole="Customer">
            <CustomerLayout>
              <Profile />
            </CustomerLayout>
          </ProtectedRoute>
        }
      />

      {/* Admin Routes */}

      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute requiredRole="Admin">
            <AdminLayout>
              <AdminDashboard />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/customers"
        element={
          <ProtectedRoute requiredRole="Admin">
            <AdminLayout>
              <Customers />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/kyc"
        element={
          <ProtectedRoute requiredRole="Admin">
            <AdminLayout>
              <KycManagement />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/policies"
        element={
          <ProtectedRoute requiredRole="Admin">
            <AdminLayout>
              <AdminPolicies />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/claims"
        element={
          <ProtectedRoute requiredRole="Admin">
            <AdminLayout>
              <Claims />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute requiredRole="Admin">
            <AdminLayout>
              <Reports />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/settings"
        element={
          <ProtectedRoute requiredRole="Admin">
            <AdminLayout>
              <Settings />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/notifications"
        element={
          <ProtectedRoute requiredRole="Admin">
            <AdminLayout>
              <AdminNotifications />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/notifications"
        element={
          <ProtectedRoute requiredRole="Customer">
            <CustomerLayout>
              <CustomerNotifications />
            </CustomerLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/claim-tracker"
        element={
          <ProtectedRoute requiredRole="Customer">
            <CustomerLayout>
              <ClaimTracker />
            </CustomerLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/receipts"
        element={
          <ProtectedRoute requiredRole="Customer">
            <CustomerLayout>
              <Receipts />
            </CustomerLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/receipts"
        element={
          <ProtectedRoute requiredRole="Admin">
            <AdminLayout>
              <ReceiptsManagement />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

        </Routes>

  );
}

export default AppRoutes;