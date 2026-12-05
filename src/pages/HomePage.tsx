import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Coffee, Mail, MapPin, Phone, Search, Tag } from 'lucide-react';
import { CoffeeImage } from '../components/CoffeeImage';
import { ProductCard } from '../components/ProductCard';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { subscribeNewsletter } from '../services/storeService';
import type { Banner, Category, Coupon, Product, StoreSettings } from '../types/store';

interface HomePageProps {
  settings: StoreSettings;
  banners: Banner[];
  categories: Category[];
  products: Product[];
  coupons: Coupon[];
  usingDemoFallback: boolean;
  onSelectProduct: (product: Product) => void;
  onGoAccount: () => void;
  onOpenAdminLogin?: () => void;
}

const DEMO_TESTIMONIALS = [
  {
    name: 'Mariana Andrade',
    role: 'Cliente de demonstração · Belo Horizonte, MG',
    quote:
      'Aroma marcante desde a abertura do pacote. Passamos a comprar o café em grãos mensalmente para o preparo matinal em casa.',
  },
  {
    name: 'Henrique Moreira',
    role: 'Cliente de demonstração · Juiz de Fora, MG',
    quote:
      'Entrega pontual, embalagem bem vedada e moagem uniforme para o coador. Transmite o cuidado típico do café mineiro.',
  },
  {
    name: 'Camila Rezende',
    role: 'Cliente de demonstração · São Paulo, SP',
    quote:
      'Presenteei minha família com o kit de degustação e todos elogiaram a apresentação e o sabor equilibrado na xícara.',
  },
];

export const HomePage: React.FC<HomePageProps> = ({
  settings,
  banners,
  categories,
  products,
  coupons,
  usingDemoFallback,
  onSelectProduct,
  onGoAccount,
  onOpenAdminLogin,
}) => {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc'>('featured');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterName, setNewsletterName] = useState('');
  const [newsletterState, setNewsletterState] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');

  const heroBanner = useMemo(
    () => banners.find((b) => b.placement === 'hero' && b.active) || banners[0],
    [banners]
  );

  const promoBanners = useMemo(
    () => banners.filter((b) => b.placement === 'promo' && b.active),
    [banners]
  );

  const featuredProducts = useMemo(
    () => products.filter((p) => p.featured && p.active),
    [products]
  );

  const promoProducts = useMemo(
    () => products.filter((p) => p.active && p.promoPrice && p.promoPrice > 0 && p.promoPrice < p.price),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!p.active) return false;
      if (selectedCategoryId !== 'all' && p.categoryId !== selectedCategoryId) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.producingRegion.toLowerCase().includes(q) ||
        p.coffeeType.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      const priceA = a.promoPrice && a.promoPrice > 0 ? a.promoPrice : a.price;
      const priceB = b.promoPrice && b.promoPrice > 0 ? b.promoPrice : b.price;
      if (sortBy === 'price_asc') return priceA - priceB;
      if (sortBy === 'price_desc') return priceB - priceA;
      return Number(b.featured) - Number(a.featured);
    });
  }, [products, selectedCategoryId, searchQuery, sortBy]);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterState('saving');
    try {
      await subscribeNewsletter(newsletterEmail, newsletterName);
      setNewsletterState('done');
      setNewsletterEmail('');
      setNewsletterName('');
    } catch {
      setNewsletterState('error');
    }
  };

  const scrollToCatalog = () => {
    document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <main className="min-h-screen bg-[#F8F4EC] text-[#2B1B14]">
      {/* Hero Banner (Editable from Admin) */}
      <section className="relative overflow-hidden bg-[#2B1B14] text-[#F8F4EC]">
        <div className="absolute inset-0">
          <CoffeeImage
            src={heroBanner?.imageUrl || '/src/assets/images/hero_minas_plantation_1796487350077.jpg'}
            alt={heroBanner?.title || 'Plantação de café em Minas Gerais'}
            className="h-full w-full object-cover opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#2B1B14]/90 via-[#2B1B14]/65 to-[#2B1B14]/25" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8 lg:py-32">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-widest uppercase text-[#C49A54]">
              {settings.slogan}
            </p>
            <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl text-balance leading-[1.08]">
              {heroBanner?.title || 'O verdadeiro sabor de Minas.'}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#E9DCC8] leading-relaxed max-w-xl">
              {heroBanner?.subtitle || 'Cafés selecionados para transformar seus momentos.'}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={scrollToCatalog}
                className="inline-flex items-center gap-2.5 rounded-lg bg-[#C49A54] px-6 py-3.5 text-sm font-semibold text-[#2B1B14] hover:bg-[#d2aa65] transition-colors whitespace-nowrap"
              >
                <span>{heroBanner?.ctaText || 'Conheça nossos cafés'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#origem"
                className="inline-flex items-center rounded-lg border border-[#E9DCC8]/35 px-5 py-3.5 text-sm font-medium text-[#F8F4EC] hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                A origem em Minas
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog & Featured Collection */}
      <section id="catalogo" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        {usingDemoFallback && (
          <div className="mb-8 rounded-xl border border-[#C49A54]/40 bg-white px-5 py-3.5 text-xs text-[#493326] flex flex-wrap items-center justify-between gap-3">
            <span>
              Exibindo catálogo inicial de demonstração. Administradores podem publicar e editar produtos reais diretamente no Painel Administrativo.
            </span>
            <button
              type="button"
              onClick={onGoAccount}
              className="font-semibold text-[#2B1B14] underline underline-offset-4 whitespace-nowrap"
            >
              Acessar conta / painel
            </button>
          </div>
        )}

        {/* Featured Spotlight */}
        {featuredProducts.length > 0 && selectedCategoryId === 'all' && !searchQuery && (
          <div className="mb-14">
            <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#493326]/10">
              <div>
                <p className="text-xs font-medium tracking-wider uppercase text-[#C49A54]">
                  Seleção em destaque
                </p>
                <h2 className="mt-1 font-display text-3xl font-semibold text-[#2B1B14]">
                  Cafés em destaque
                </h2>
              </div>
              <span className="text-xs text-[#493326]/80">
                Produção mineira selecionada · Estoque atualizado em tempo real
              </span>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredProducts.slice(0, 3).map((product) => (
                <ProductCard key={product.id} product={product} onSelect={onSelectProduct} />
              ))}
            </div>
          </div>
        )}

        {/* Interactive Category Filter + Search Bar */}
        <div className="flex flex-col gap-5 pb-6 border-b border-[#493326]/10">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-medium tracking-wider uppercase text-[#C49A54]">
                Catálogo MR Castelo Café
              </p>
              <h2 className="mt-1 font-display text-3xl font-semibold text-[#2B1B14]">
                Explore nossas categorias
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 sm:w-64 sm:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#493326]/60" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar café, região ou acessório..."
                  className="w-full rounded-lg border border-[#493326]/20 bg-white pl-9 pr-3 py-2 text-sm text-[#2B1B14] focus:border-[#C49A54] focus:outline-none"
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'featured' | 'price_asc' | 'price_desc')}
                aria-label="Ordenar catálogo"
                className="rounded-lg border border-[#493326]/20 bg-white px-3 py-2 text-sm text-[#2B1B14] focus:border-[#C49A54] focus:outline-none"
              >
                <option value="featured">Destaques primeiro</option>
                <option value="price_asc">Menor preço</option>
                <option value="price_desc">Maior preço</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategoryId('all')}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                selectedCategoryId === 'all'
                  ? 'bg-[#2B1B14] text-[#F8F4EC]'
                  : 'bg-white text-[#493326] border border-[#493326]/15 hover:bg-[#E9DCC8]/50'
              }`}
            >
              Todos ({products.filter((p) => p.active).length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                  selectedCategoryId === cat.id
                    ? 'bg-[#2B1B14] text-[#F8F4EC]'
                    : 'bg-white text-[#493326] border border-[#493326]/15 hover:bg-[#E9DCC8]/50'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Catalog Grid */}
        {filteredProducts.length === 0 ? (
          <div className="mt-10 rounded-xl bg-white border border-[#493326]/10 p-12 text-center">
            <Coffee className="mx-auto h-9 w-9 text-[#C49A54]" />
            <h3 className="mt-3 font-display text-2xl font-semibold">
              Nenhum produto encontrado nesta seleção
            </h3>
            <p className="mt-1 text-sm text-[#493326]">
              Limpe o filtro de busca ou selecione outra categoria para visualizar o catálogo completo.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategoryId('all');
                setSearchQuery('');
              }}
              className="mt-5 rounded-lg bg-[#2B1B14] px-5 py-2.5 text-xs font-medium text-[#F8F4EC] hover:bg-[#493326]"
            >
              Ver todos os produtos
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} onSelect={onSelectProduct} />
            ))}
          </div>
        )}

        {/* Active Offers & Coupons */}
        {(promoProducts.length > 0 || coupons.length > 0 || promoBanners.length > 0) && (
          <div className="mt-14 rounded-xl bg-[#2B1B14] text-[#F8F4EC] p-6 sm:p-8 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#C49A54]">
                <Tag className="h-4 w-4" />
                <span>Ofertas especiais</span>
              </div>
              <h3 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-white">
                {promoBanners[0]?.title || 'Condições especiais para a sua próxima xícara'}
              </h3>
              <p className="mt-1.5 text-sm text-[#E9DCC8] max-w-2xl">
                {promoBanners[0]?.subtitle ||
                  'Frete Grátis para todo o Guarujá! Para outras regiões, o valor do frete será combinado diretamente pelo WhatsApp.'}
              </p>
            </div>

            {coupons.length > 0 && (
              <div className="flex flex-wrap gap-3 shrink-0">
                {coupons.slice(0, 2).map((coupon) => (
                  <div
                    key={coupon.id}
                    className="rounded-lg border border-[#C49A54]/45 bg-[#493326]/60 px-4 py-3"
                  >
                    <p className="font-mono text-sm font-semibold tracking-wider text-[#C49A54]">
                      {coupon.code}
                    </p>
                    <p className="mt-0.5 text-xs text-[#E9DCC8]">{coupon.description}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Origin & Minas Gerais Coffee Tradition (CMS Editable) */}
      <section id="origem" className="bg-white border-y border-[#493326]/10 py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
            <div className="lg:col-span-6 overflow-hidden rounded-xl bg-[#E9DCC8]/30">
              <CoffeeImage
                src="/src/assets/images/origin_minas_roastery_1796487350010.jpg"
                alt="Torrefação artesanal de café em Minas Gerais"
                className="h-full w-full object-cover min-h-[300px]"
              />
            </div>

            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div>
                <p className="text-xs font-medium tracking-wider uppercase text-[#C49A54]">
                  Origem & Tradição
                </p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#2B1B14] text-balance">
                  {settings.originTitle}
                </h2>
                <p className="mt-3 text-base leading-relaxed text-[#493326]">
                  {settings.originText}
                </p>
              </div>

              <div className="border-t border-[#493326]/10 pt-5">
                <h3 className="font-display text-2xl font-semibold text-[#2B1B14]">
                  {settings.traditionTitle}
                </h3>
                <p className="mt-2 text-sm sm:text-base leading-relaxed text-[#493326]">
                  {settings.traditionText}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-[#493326]/10 pt-5">
                <div>
                  <p className="text-sm font-semibold text-[#2B1B14]">Seleção transparente</p>
                  <p className="mt-1 text-xs text-[#493326]/85 leading-relaxed">
                    Cada produto exibe origem, região produtora e moagem informadas no cadastro.
                  </p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#2B1B14]">Controle de frescor</p>
                  <p className="mt-1 text-xs text-[#493326]/85 leading-relaxed">
                    Estoque atualizado em tempo real para você receber sempre lotes disponíveis.
                  </p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#2B1B14]">Entrega ou retirada</p>
                  <p className="mt-1 text-xs text-[#493326]/85 leading-relaxed">
                    Cálculo transparente por CEP e opção de retirada no ponto cadastrado.
                  </p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#2B1B14]">Pagamento seguro</p>
                  <p className="mt-1 text-xs text-[#493326]/85 leading-relaxed">
                    Pix com código copia e cola e acompanhamento completo de cada pedido.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Customer Testimonials & Newsletter */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-8 border-b border-[#493326]/10">
          <div>
            <p className="text-xs font-medium tracking-wider uppercase text-[#C49A54]">
              Experiência na xícara
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold text-[#2B1B14]">
              Relatos de apreciação
            </h2>
          </div>
          <span className="text-xs text-[#493326]/75">
            Exemplos ilustrativos de avaliação de clientes
          </span>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {DEMO_TESTIMONIALS.map((t) => (
            <blockquote
              key={t.name}
              className="flex flex-col justify-between rounded-xl bg-white p-6 border border-[#493326]/10"
            >
              <p className="text-sm leading-relaxed text-[#493326]">“{t.quote}”</p>
              <footer className="mt-5 pt-4 border-t border-[#493326]/10">
                <p className="text-sm font-semibold text-[#2B1B14]">{t.name}</p>
                <p className="text-xs text-[#493326]/75">{t.role}</p>
              </footer>
            </blockquote>
          ))}
        </div>

        {/* Newsletter */}
        <div className="mt-14 rounded-xl bg-[#E9DCC8]/55 border border-[#493326]/10 p-6 sm:p-10">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6">
              <p className="text-xs font-medium uppercase tracking-wider text-[#493326]">
                Novidades e lançamentos
              </p>
              <h3 className="mt-1 font-display text-3xl font-semibold text-[#2B1B14]">
                Receba avisos de novas safras e edições
              </h3>
              <p className="mt-2 text-sm text-[#493326]">
                Cadastre seu e-mail para acompanhar novidades de catálogo e condições especiais da MR Castelo Café.
              </p>
            </div>

            <form
              onSubmit={handleNewsletterSubmit}
              className="lg:col-span-6 flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <input
                type="text"
                value={newsletterName}
                onChange={(e) => setNewsletterName(e.target.value)}
                placeholder="Seu nome"
                className="rounded-lg border border-[#493326]/20 bg-white px-4 py-3 text-sm text-[#2B1B14] focus:border-[#C49A54] focus:outline-none sm:w-40"
              />
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Seu melhor e-mail"
                className="flex-1 rounded-lg border border-[#493326]/20 bg-white px-4 py-3 text-sm text-[#2B1B14] focus:border-[#C49A54] focus:outline-none"
              />
              <button
                type="submit"
                disabled={newsletterState === 'saving'}
                className="rounded-lg bg-[#2B1B14] px-6 py-3 text-sm font-medium text-[#F8F4EC] hover:bg-[#493326] transition-colors whitespace-nowrap"
              >
                {newsletterState === 'saving' ? 'Enviando...' : 'Inscrever-se'}
              </button>
            </form>
          </div>
          {newsletterState === 'done' && (
            <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              Inscrição registrada com sucesso.
            </p>
          )}
          {newsletterState === 'error' && (
            <p className="mt-3 text-xs text-red-700">
              Não foi possível concluir o cadastro agora. Tente novamente.
            </p>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer id="contato" className="bg-[#2B1B14] text-[#E9DCC8] border-t border-[#493326]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-5 space-y-3">
              <p className="font-display text-3xl font-semibold text-white">
                {settings.brandName}
              </p>
              <p className="text-sm text-[#C49A54]">{settings.slogan}</p>
              <p className="text-sm text-[#E9DCC8]/85 leading-relaxed max-w-md">
                {settings.aboutText}
              </p>
              <div className="pt-2">
                <PWAInstallButton variant="light" />
              </div>
            </div>

            <div className="md:col-span-4 space-y-2.5 text-sm">
              <p className="font-semibold text-white">Contato e Retirada</p>
              <p className="flex items-start gap-2 text-[#E9DCC8]/85">
                <Mail className="h-4 w-4 text-[#C49A54] shrink-0 mt-0.5" />
                <span>{settings.contactEmail}</span>
              </p>
              <p className="flex items-start gap-2 text-[#E9DCC8]/85">
                <Phone className="h-4 w-4 text-[#C49A54] shrink-0 mt-0.5" />
                <span>{settings.contactPhone}</span>
              </p>
              <p className="flex items-start gap-2 text-[#E9DCC8]/85">
                <MapPin className="h-4 w-4 text-[#C49A54] shrink-0 mt-0.5" />
                <span>{settings.pickupAddress} ({settings.pickupHours})</span>
              </p>
            </div>

            <div className="md:col-span-3 space-y-2.5 text-sm">
              <p className="font-semibold text-white">Navegação</p>
              <div className="flex flex-col items-start gap-2 text-[#E9DCC8]/85">
                <a href="#catalogo" className="hover:text-white transition-colors">
                  Catálogo de produtos
                </a>
                <a href="#origem" className="hover:text-white transition-colors">
                  Origem em Minas Gerais
                </a>
                <button
                  type="button"
                  onClick={onGoAccount}
                  className="hover:text-white transition-colors"
                >
                  Minha conta e pedidos
                </button>
                {onOpenAdminLogin && (
                  <button
                    type="button"
                    onClick={onOpenAdminLogin}
                    className="hover:text-white transition-colors"
                  >
                    Acesso Administrativo
                  </button>
                )}
                {settings.instagramUrl && (
                  <a
                    href={settings.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    Instagram
                  </a>
                )}
                {settings.facebookUrl && (
                  <a
                    href={settings.facebookUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    Facebook
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-[#E9DCC8]/70">
            <span>© {new Date().getFullYear()} {settings.brandName}. Todos os direitos reservados.</span>
            <span>{settings.storeAddress}</span>
          </div>
        </div>
      </footer>
    </main>
  );
};
