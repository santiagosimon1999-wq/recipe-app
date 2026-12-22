import type { Page } from '@playwright/test'

export const MOCK_BACKEND = process.env.E2E_MOCK_BACKEND === '1'

const recipe = {
  id: 999001,
  title: 'E2E rice bowl',
  description: 'Synthetic recipe for anonymous browser smoke tests.',
  ingredients: ['1 cup rice', '1 tsp salt'],
  instructions: 'Cook rice and season.',
  category: 'Lunch',
  calories: 300,
  protein: 5,
  carbs: 65,
  fat: 2,
  cooking_time_minutes: 20,
  servings: 2,
  image_url: '/icons/icon-192.png',
  is_public: true,
  created_at: '2025-01-01T00:00:00Z',
  updated_at: '2025-01-01T00:00:00Z',
  user_id: '00000000-0000-4000-8000-000000000001',
  author_id: '00000000-0000-4000-8000-000000000001',
  author: { username: 'fixture-chef', display_name: 'Fixture Chef' },
}

export async function installMockBackend(page: Page) {
  // Let only the local preview server through; no real API or third-party
  // requests are needed for this suite. Mutation requests are rejected.
  await page.route('**/*', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.origin === 'http://127.0.0.1:4173') return route.continue()
    if (url.origin !== 'https://savora-e2e.invalid') return route.abort()

    const headers = {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, HEAD, OPTIONS',
      'access-control-allow-headers': 'authorization, apikey, x-client-info, content-type, accept, accept-profile, profile, prefer, range, range-unit',
      'access-control-expose-headers': 'content-range',
    }
    if (request.method() === 'OPTIONS') {
      return route.fulfill({ status: 204, headers })
    }
    if (request.method() !== 'GET' && request.method() !== 'HEAD') {
      return route.fulfill({ status: 405, headers, json: { message: 'Read-only fixture' } })
    }

    let rows: unknown[]
    switch (url.pathname) {
      case '/rest/v1/recipes':
        rows = [recipe]
        break
      case '/rest/v1/recipe_like_counts':
      case '/rest/v1/recipe_categories':
      case '/rest/v1/category_groups':
      case '/rest/v1/categories':
      case '/rest/v1/comments':
      case '/rest/v1/recipe_likes':
        rows = []
        break
      default:
        return route.fulfill({ status: 404, headers, json: { message: 'Unhandled fixture endpoint' } })
    }
    return route.fulfill({ status: 200, headers, json: rows })
  })
}
