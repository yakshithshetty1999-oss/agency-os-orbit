import { createFileRoute } from '@tanstack/react-router';
import { AgencyLoginPage } from '@/components/demo-access/AgencyLoginPage';
import { seo } from '@/lib/seo';
export const Route = createFileRoute('/agency-login')({head:()=>seo('Agency sign-in & demo accounts','Sign in to Agency OS or explore isolated Orbit Demo Agency accounts.'),component:AgencyLoginPage});
