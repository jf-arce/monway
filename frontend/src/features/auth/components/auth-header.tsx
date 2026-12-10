import { Title } from "@/components/title"
import { Link } from "react-router"

export function AuthHeader({ title, question, linkText, to }: { title: string; question: string; linkText: string; to: string }) {
  return (
    <header>
      <Title as="h2">{title}</Title>
      <p className="mt-2 text-sm text-muted-foreground">
        {question}{" "}
        {/* Se lee como texto; el área táctil se extiende con after: */}
        <Link to={to} className="relative font-medium text-primary underline-offset-4 outline-none after:absolute after:inset-x-0 after:-inset-y-3 hover:underline focus-visible:underline">
          {linkText}
        </Link>
      </p>
    </header>
  )
}