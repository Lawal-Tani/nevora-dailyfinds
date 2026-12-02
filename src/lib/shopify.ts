import { Category, Product, ProductVariant } from '../data/products';

const SHOPIFY_DOMAIN = (import.meta.env.VITE_SHOPIFY_STORE_DOMAIN || '').trim();
const SHOPIFY_TOKEN = (import.meta.env.VITE_SHOPIFY_STOREFRONT_ACCESS_TOKEN || '').trim();
const API_VERSION = '2025-01';

export const WHATSAPP_NUMBER = (import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/[^\d]/g, '');

export const isShopifyConfigured = (): boolean => {
  return Boolean(SHOPIFY_DOMAIN && SHOPIFY_TOKEN);
};

interface GraphQLResponse<T> {
  data?: T;
  errors?: Array<{ message: string }>;
}

async function shopifyFetch<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  if (!isShopifyConfigured()) {
    throw new Error('Shopify Storefront API credentials are not configured.');
  }

  const endpoint = `https://${SHOPIFY_DOMAIN.replace(/^https?:\/\//, '')}/api/${API_VERSION}/graphql.json`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Storefront-Access-Token': SHOPIFY_TOKEN,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    throw new Error(`Shopify Storefront HTTP ${res.status}`);
  }

  const json = (await res.json()) as GraphQLResponse<T>;
  if (json.errors && json.errors.length > 0) {
    throw new Error(json.errors.map((e) => e.message).join('; '));
  }
  if (!json.data) {
    throw new Error('Shopify returned an empty response.');
  }
  return json.data;
}

interface ShopifyProductNode {
  id: string;
  handle: string;
  title: string;
  description: string;
  productType: string;
  tags: string[];
  availableForSale: boolean;
  featuredImage: { url: string; altText: string | null } | null;
  variants: {
    edges: Array<{
      node: {
        id: string;
        title: string;
        availableForSale: boolean;
        price: { amount: string; currencyCode: string };
        compareAtPrice: { amount: string; currencyCode: string } | null;
      };
    }>;
  };
}

function mapCategory(productType: string, tags: string[]): Exclude<Category, 'All'> {
  const haystack = `${productType} ${tags.join(' ')}`.toLowerCase();
  if (haystack.includes('party') || haystack.includes('hosting') || haystack.includes('table')) {
    return 'Party Supplies';
  }
  if (haystack.includes('gift') || haystack.includes('hamper') || haystack.includes('box')) {
    return 'Curated Gifts';
  }
  return 'Home Essentials';
}

function splitDescription(raw: string): { subtitle: string; description: string; details: string[] } {
  const cleaned = raw.trim();
  if (!cleaned) {
    return {
      subtitle: 'Thoughtfully selected by NEVORA Lagos',
      description: 'Curated with restraint for everyday living, hosting, and gifting.',
      details: [
        'Hand-inspected at our Lagos studio before dispatch',
        'Complimentary signature gift wrapping available at checkout',
      ],
    };
  }

  const lines = cleaned
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const bulletLines = lines
    .filter((l) => /^[-•*]/.test(l))
    .map((l) => l.replace(/^[-•*]\s*/, ''));

  const proseLines = lines.filter((l) => !/^[-•*]/.test(l));
  const fullProse = proseLines.join(' ') || cleaned;
  const firstSentence = fullProse.split(/(?<=[.!?])\s+/)[0] || fullProse;
  const subtitle =
    firstSentence.length > 72 ? `${firstSentence.slice(0, 69).trim()}…` : firstSentence;

  return {
    subtitle,
    description: fullProse,
    details:
      bulletLines.length > 0
        ? bulletLines
        : [
            'Thoughtfully curated by NEVORA Lagos',
            'Protective packaging for Lagos & nationwide courier delivery',
            'Complimentary satin-ribbon gift presentation available',
          ],
  };
}

const PRODUCTS_QUERY = `
  query NevoraCatalog($first: Int!) {
    products(first: $first, sortKey: BEST_SELLING) {
      edges {
        node {
          id
          handle
          title
          description
          productType
          tags
          availableForSale
          featuredImage {
            url
            altText
          }
          variants(first: 10) {
            edges {
              node {
                id
                title
                availableForSale
                price {
                  amount
                  currencyCode
                }
                compareAtPrice {
                  amount
                  currencyCode
                }
              }
            }
          }
        }
      }
    }
  }
`;

export async function fetchShopifyProducts(): Promise<Product[]> {
  const data = await shopifyFetch<{
    products: { edges: Array<{ node: ShopifyProductNode }> };
  }>(PRODUCTS_QUERY, { first: 48 });

  return data.products.edges.map(({ node }) => {
    const variantDetails: ProductVariant[] = node.variants.edges.map(({ node: v }) => {
      const price = Number(v.price.amount);
      const compare = v.compareAtPrice ? Number(v.compareAtPrice.amount) : undefined;
      return {
        id: v.id,
        title: v.title === 'Default Title' ? 'Standard' : v.title,
        price,
        compareAtPrice: compare && compare > price ? compare : undefined,
        availableForSale: v.availableForSale,
      };
    });

    const primary = variantDetails[0];
    const lowestPrice =
      variantDetails.length > 0
        ? Math.min(...variantDetails.map((v) => v.price))
        : 0;
    const compareAt = primary?.compareAtPrice;
    const lowerTags = node.tags.map((t) => t.toLowerCase());

    const isDailyDeal =
      Boolean(compareAt && compareAt > lowestPrice) ||
      lowerTags.some((t) =>
        ['daily-deal', 'daily_deal', 'daily deals', 'deal', 'sale', 'limited-offer'].includes(t)
      );

    const dealLabel = lowerTags.includes('limited-offer')
      ? 'LIMITED OFFER'
      : isDailyDeal
      ? 'NEVORA DAILY DEAL'
      : undefined;

    const editorialTag = lowerTags.includes('bestseller')
      ? 'Bestseller'
      : lowerTags.includes('new')
      ? 'New Arrival'
      : lowerTags.includes('signature')
      ? 'Signature Edit'
      : undefined;

    const { subtitle, description, details } = splitDescription(node.description);

    return {
      id: node.id,
      handle: node.handle,
      name: node.title,
      subtitle,
      category: mapCategory(node.productType, node.tags),
      price: lowestPrice,
      compareAtPrice: compareAt,
      isDailyDeal,
      dealLabel,
      inStock: node.availableForSale,
      image: node.featuredImage?.url || '/images/hero-editorial.jpg',
      variants:
        variantDetails.length > 0
          ? variantDetails.map((v) => v.title)
          : ['Standard'],
      variantDetails,
      description,
      details,
      dimensions: 'See studio notes · Ships from Lagos',
      dispatchNote: 'Same-day Lagos Island delivery · Nationwide dispatch available',
      tag: editorialTag,
    };
  });
}

const CART_CREATE_MUTATION = `
  mutation NevoraCartCreate($input: CartInput!) {
    cartCreate(input: $input) {
      cart {
        id
        checkoutUrl
      }
      userErrors {
        field
        message
      }
    }
  }
`;

export interface CheckoutLineInput {
  merchandiseId: string;
  quantity: number;
}

export async function createShopifyCheckoutUrl(
  lines: CheckoutLineInput[],
  note?: string
): Promise<string> {
  const data = await shopifyFetch<{
    cartCreate: {
      cart: { id: string; checkoutUrl: string } | null;
      userErrors: Array<{ field: string[] | null; message: string }>;
    };
  }>(CART_CREATE_MUTATION, {
    input: {
      lines,
      ...(note ? { note } : {}),
    },
  });

  const errors = data.cartCreate.userErrors;
  if (errors && errors.length > 0) {
    throw new Error(errors.map((e) => e.message).join('; '));
  }
  const url = data.cartCreate.cart?.checkoutUrl;
  if (!url) {
    throw new Error('Could not create Shopify checkout session.');
  }
  return url;
}
