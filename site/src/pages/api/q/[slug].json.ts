import type { APIRoute } from 'astro';
import { questions } from '../../../lib/data';
import { questionJson } from '../../../lib/api';

export const getStaticPaths = () => questions.map((q) => ({ params: { slug: q.slug }, props: { q } }));
export const GET: APIRoute = ({ props }) => new Response(JSON.stringify(questionJson(props.q)), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
