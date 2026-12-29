import type { APIRoute } from 'astro';
import { products } from '../../../lib/data';
import { productJson, SOURCE } from '../../../lib/api';

export const getStaticPaths = () => Object.values(products).filter((p) => p.verdict).map((p) => ({ params: { slug: p.slug }, props: { p } }));
export const GET: APIRoute = ({ props }) => new Response(JSON.stringify({ ...productJson(props.p), source: SOURCE }), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
