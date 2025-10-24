// Home.tsx
import { useEffect } from "react";
import {useNavigationType } from "react-router-dom";
import { useUI } from "../../context/UIContext";
import HeaderHome from "../../components/Home/HeaderHome";
import HeroSectionHome from "../../components/Home/HeroSectionHome";
import FooterHome from "../../components/Home/FooterHome";
import ModalComenzar from "../../components/ModalComenzar";

export default function Home() {
    const { email, mostrarModal, setMostrarModal } = useUI();
    const navigationType = useNavigationType();

    useEffect(() => {
        if (navigationType === "POP" && email.trim() !== "") {
            console.log("🔙 Usuario volvió con botón atrás a /home");
            setMostrarModal(true);
        }
    }, [navigationType, email, setMostrarModal]);

    return (
        <>
            {mostrarModal && <ModalComenzar />}
            <HeaderHome />
            <HeroSectionHome />
            <FooterHome />
        </>
    );
}
