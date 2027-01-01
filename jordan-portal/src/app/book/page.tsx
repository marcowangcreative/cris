import { FrontDoor } from "@/components/front/door";
import { FrontFrame } from "@/components/front/frame";

export const metadata = { title: "Book" };

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const query = await searchParams;
  return (
    <FrontFrame>
      <FrontDoor open error={query.error ?? ""} />
    </FrontFrame>
  );
}
