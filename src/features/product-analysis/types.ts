export type ProductAnalysisResponse = {
  success: true;
  message?: string;
  barcode: string;
  data: {
    barcode: string;
    product_name: string;
    brand?: string | null;
    quantity?: string | null;
    categories?: string[] | null;
    images?: {
      front_url?: string | null;
      ingredients_url?: string | null;
      nutrition_url?: string | null;
      all_images?: Record<string, unknown> | null;
    } | null;
    nutrition?: {
      label_basis?: string | null;
      energy_kcal_100g?: number | null;
      sugars_100g?: number | null;
      added_sugars_100g?: number | null;
      added_sugars_serving?: number | null;
      label_values?: {
        sugars?: { value?: number | null; unit?: string | null } | null;
      } | null;
    } | null;
    ingredients?: {
      raw_text?: string | null;
      items?: string[] | null;
    } | null;
    health_scores?: {
      nutriscore_grade?: string | null;
      nutriscore_description?: string | null;
      nova_group?: number | null;
      nova_description?: string | null;
    } | null;
    safety_alerts?: {
      additives?: unknown[] | null;
      additives_count?: number | null;
    } | null;
  };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function hasOptionalString(record: Record<string, unknown>, key: string) {
  return !(key in record) || record[key] === null || typeof record[key] === 'string';
}

function hasOptionalNumber(record: Record<string, unknown>, key: string) {
  return !(key in record) || record[key] === null || typeof record[key] === 'number';
}

function hasOptionalStringArray(record: Record<string, unknown>, key: string) {
  return (
    !(key in record) ||
    record[key] === null ||
    (Array.isArray(record[key]) && record[key].every((item) => typeof item === 'string'))
  );
}

export function isProductAnalysisResponse(value: unknown): value is ProductAnalysisResponse {
  if (
    !isRecord(value) ||
    value.success !== true ||
    typeof value.barcode !== 'string' ||
    !isRecord(value.data)
  ) {
    return false;
  }

  const { data } = value;
  if (
    typeof data.barcode !== 'string' ||
    typeof data.product_name !== 'string' ||
    !hasOptionalString(value, 'message') ||
    !hasOptionalString(data, 'brand') ||
    !hasOptionalString(data, 'quantity') ||
    !hasOptionalStringArray(data, 'categories')
  ) {
    return false;
  }

  if (data.images !== undefined && data.images !== null) {
    if (
      !isRecord(data.images) ||
      !hasOptionalString(data.images, 'front_url') ||
      !hasOptionalString(data.images, 'ingredients_url') ||
      !hasOptionalString(data.images, 'nutrition_url') ||
      ('all_images' in data.images &&
        data.images.all_images !== null &&
        !isRecord(data.images.all_images))
    ) {
      return false;
    }
  }

  if (data.nutrition !== undefined && data.nutrition !== null) {
    if (
      !isRecord(data.nutrition) ||
      !hasOptionalString(data.nutrition, 'label_basis') ||
      !hasOptionalNumber(data.nutrition, 'energy_kcal_100g') ||
      !hasOptionalNumber(data.nutrition, 'sugars_100g') ||
      !hasOptionalNumber(data.nutrition, 'added_sugars_100g') ||
      !hasOptionalNumber(data.nutrition, 'added_sugars_serving')
    ) {
      return false;
    }

    const labelValues = data.nutrition.label_values;
    if (labelValues !== undefined && labelValues !== null) {
      if (!isRecord(labelValues)) {
        return false;
      }
      const sugars = labelValues.sugars;
      if (
        sugars !== undefined &&
        sugars !== null &&
        (!isRecord(sugars) ||
          !hasOptionalNumber(sugars, 'value') ||
          !hasOptionalString(sugars, 'unit'))
      ) {
        return false;
      }
    }
  }

  if (data.ingredients !== undefined && data.ingredients !== null) {
    if (
      !isRecord(data.ingredients) ||
      !hasOptionalString(data.ingredients, 'raw_text') ||
      !hasOptionalStringArray(data.ingredients, 'items')
    ) {
      return false;
    }
  }

  if (data.health_scores !== undefined && data.health_scores !== null) {
    if (
      !isRecord(data.health_scores) ||
      !hasOptionalString(data.health_scores, 'nutriscore_grade') ||
      !hasOptionalString(data.health_scores, 'nutriscore_description') ||
      !hasOptionalNumber(data.health_scores, 'nova_group') ||
      !hasOptionalString(data.health_scores, 'nova_description')
    ) {
      return false;
    }
  }

  if (data.safety_alerts !== undefined && data.safety_alerts !== null) {
    if (
      !isRecord(data.safety_alerts) ||
      ('additives' in data.safety_alerts &&
        data.safety_alerts.additives !== null &&
        !Array.isArray(data.safety_alerts.additives)) ||
      !hasOptionalNumber(data.safety_alerts, 'additives_count')
    ) {
      return false;
    }
  }

  return true;
}

export function parseProductAnalysisResponse(
  serialized: string | string[] | undefined,
): ProductAnalysisResponse | null {
  if (typeof serialized !== 'string') {
    return null;
  }

  try {
    const value: unknown = JSON.parse(serialized);
    return isProductAnalysisResponse(value) ? value : null;
  } catch (error) {
    if (error instanceof SyntaxError) {
      return null;
    }
    throw error;
  }
}
