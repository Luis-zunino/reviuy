import { test, expect } from '../fixtures/auth.fixture';
import type { Page } from '@playwright/test';

const ADDRESS_INFO = [
  {
    address: {
      'ISO3166-2-lvl4': 'UY-MO',
      city: 'Montevideo',
      country: 'Uruguay',
      country_code: 'uy',
      house_number: '',
      postcode: '11000',
      road: '18 de Julio',
      state: 'Montevideo',
      suburb: 'Centro',
    },
    addresstype: 'city',
    boundingbox: ['-34.95', '-34.8', '-56.4', '-56.0'],
    class: 'boundary',
    display_name: 'Montevideo, Uruguay',
    importance: 0.5,
    lat: '-34.9011',
    licence: 'ODbL',
    lon: '-56.1645',
    name: 'Montevideo',
    osm_id: 2929054,
    osm_type: 'relation',
    place_id: 1,
    place_rank: 16,
    type: 'administrative',
  },
];

const mockAddressLookup = (page: Page) =>
  page.route('https://nominatim.openstreetmap.org/lookup*', (route) =>
    route.fulfill({ json: ADDRESS_INFO })
  );

test.describe('Address — página de detalle por dirección', () => {
  test('carga con los elementos principales para Montevideo', async ({ page }) => {
    await mockAddressLookup(page);
    // R2929054 = Montevideo, Uruguay (relation osm_id=2929054)
    await page.goto('/address/R2929054');

    // Debe mostrar el título de la página (dentro de PageWithSidebar)
    await expect(page.getByRole('heading', { name: 'Reseñas', exact: true })).toBeVisible({
      timeout: 15000,
    });

    // Debe mostrar el nombre de la dirección (Montevideo) en el sidebar
    await expect(page.getByText(/Montevideo/i).first()).toBeVisible({
      timeout: 15000,
    });

    // Debe mostrar el mapa en la sidebar
    await expect(page.locator('.leaflet-container').first()).toBeVisible({ timeout: 10000 });

    // Debe mostrar el botón "Compartí tu experiencia"
    await expect(page.getByRole('button', { name: /compartí/i }).first()).toBeVisible();
  });

  test('muestra mensaje de estado vacío cuando no hay reseñas', async ({ authPage }) => {
    await mockAddressLookup(authPage);
    await authPage.goto('/address/R2929054');

    // Esperar que cargue la dirección (Montevideo ahora en <p> del sidebar)
    await expect(authPage.getByText(/Montevideo/i).first()).toBeVisible({
      timeout: 15000,
    });

    // Debe mostrar el mensaje de estado vacío
    await expect(authPage.getByText('Aún no hay reseñas para esta dirección')).toBeVisible();
  });
});
