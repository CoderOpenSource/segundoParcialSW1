// src/routes/AppRouter.tsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "../pages/auth/Login";
import Home from "../pages/public/Home";
import Verification from "../pages/Verificacion/Verification";
import Register from "../pages/user/Register";
import Layout from "../components/layout/Layout";
import Dashboard from "../components/layout/Dashboard";
import PrivateRoute from "./PrivateRoute";
import PublicRoute from "./PublicRoute";
import MisProyectos from "../components/projects/MisProyectos"; // Ajusta la ruta si es distinta
import Colaboraciones from "../components/projects/Colaboraciones.tsx";
import DetalleProyecto from "../components/projects/DetalleProyecto.tsx";
import PizarraView from "../components/projects/pizarra/PizarraView.tsx";
import VistaAceptarInvitacion from "../components/projects/AceptarInvitacion.tsx";
import PizarraView2 from "../components/projects/pizarra/PizarraView2.tsx";
import ClassDiagramView from "../components/projects/diagram/ClassDiagramView.tsx";
export default function AppRouter() {
    return (
        <BrowserRouter>
            <Routes>

                {/* Redirección base */}
                <Route path="/" element={<Navigate to="/home" />} />
                <Route path="/pizarra2" element={< PizarraView2 />} />
                <Route path="/invitacion/:token" element={<VistaAceptarInvitacion />} /> {/* Fuera de PublicRoute */}

                {/* Rutas públicas */}
                <Route element={<PublicRoute />}>
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/home" element={<Home />} />
                    <Route path="/verification" element={<Verification />} />
                </Route>

                {/* Rutas privadas (requieren token) */}
                <Route element={<PrivateRoute />}>
                    <Route path="/main" element={<Layout />}>
                        <Route index element={<Dashboard />} />
                        <Route path="proyectos" element={<MisProyectos />} />
                        <Route path="colaboraciones" element={<Colaboraciones />} />
                        <Route path="/main/proyectos/:uuid" element={<DetalleProyecto />} />
                        <Route path="/main/proyectos/:uuid/pizarra" element={<PizarraView />} />
                        <Route path="/main/proyectos/:uuid/diagramas" element={<ClassDiagramView />} />
                        {/* Aquí puedes seguir agregando más rutas privadas */}
                    </Route>
                </Route>


            </Routes>
        </BrowserRouter>
    );
}
