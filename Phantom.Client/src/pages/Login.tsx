import { useSearchParams } from "react-router-dom";

export default function Login() {
    const [searchParams] = useSearchParams();
    const returnUrl = searchParams.get("returnPath");
    return (
        <>
         <h1>Login Page</h1>
         <h1>Params: { returnUrl }</h1>
        </>
    );
} 