import AuthForm from "@/components/jual-mobil/AuthForm";
import { SELL_CAR_PATH } from "@/lib/routes";

export const metadata = { title: "Daftar" };

export default function RegisterPage() {
  return <AuthForm initialMode="register" redirectTo={SELL_CAR_PATH} />;
}
