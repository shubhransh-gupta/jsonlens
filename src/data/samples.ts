export const DEMO_JSON = `{
  "user": {
    "id": 10293,
    "name": "Alex Morgan",
    "email": "alex@example.com",
    "preferences": {
      "theme": "dark",
      "notifications": true
    },
    "address": {
      "city": "Bangalore",
      "country": "India",
      "coordinates": {
        "lat": 12.9716,
        "lng": 77.5946
      }
    }
  },
  "orders": [
    {
      "id": "ORD-1001",
      "status": "delivered",
      "total": 1299,
      "items": [
        {
          "name": "Keyboard",
          "quantity": 1
        }
      ]
    },
    {
      "id": "ORD-1002",
      "status": "shipped",
      "total": 2499,
      "items": [
        {
          "name": "Monitor",
          "quantity": 1
        },
        {
          "name": "USB-C Hub",
          "quantity": 2
        }
      ]
    }
  ],
  "metadata": {
    "version": "2.1.0",
    "generated_at": "2026-03-20T10:30:00Z",
    "source": "api"
  }
}`

export const SAMPLES = {
  simple: `{
  "name": "Shubhransh",
  "skills": ["Swift", "SwiftUI", "AI"],
  "active": true
}`,
  nested: `{
  "status": "success",
  "data": {
    "users": [
      { "id": 1, "name": "Alice", "role": "admin" },
      { "id": 2, "name": "Bob", "role": "user" }
    ],
    "pagination": { "page": 1, "total": 2 }
  }
}`,
  ecommerce: `{
  "order_id": "ORD-7890",
  "customer": {
    "name": "Jane Doe",
    "email": "jane@example.com"
  },
  "items": [
    { "sku": "IP15-P", "name": "iPhone 15 Pro", "price": 999, "qty": 1 },
    { "sku": "APP2", "name": "AirPods Pro 2", "price": 249, "qty": 2 }
  ],
  "total": 1497,
  "currency": "USD"
}`,
  github: `{
  "id": 28457823,
  "name": "jsonlens",
  "full_name": "shubhransh-gupta/jsonlens",
  "private": false,
  "html_url": "https://github.com/shubhransh-gupta/jsonlens",
  "description": "A fast, private JSON playground",
  "fork": false,
  "stargazers_count": 42,
  "language": "TypeScript",
  "topics": ["json", "developer-tools", "react"]
}`,
  fruits: `{
  "fruits": [
    {
      "name": "Apple",
      "color": "#FF0000",
      "details": { "type": "Pome", "season": "Fall" },
      "nutrients": { "calories": 52, "fiber": "2.4g", "vitaminC": "4.6mg" }
    },
    {
      "name": "Banana",
      "color": "#FFE135",
      "details": { "type": "Berry", "season": "Year-round" },
      "nutrients": { "calories": 89, "fiber": "2.6g", "vitaminC": "8.7mg" }
    },
    {
      "name": "Orange",
      "color": "#FFA500",
      "details": { "type": "Citrus", "season": "Winter" },
      "nutrients": { "calories": 47, "fiber": "2.4g", "vitaminC": "53.2mg" }
    }
  ]
}`,
  complex: `{
  "company": {
    "name": "TechCorp",
    "departments": [
      {
        "id": "eng",
        "teams": [
          {
            "name": "Platform",
            "members": [
              { "id": 1, "name": "Alex", "skills": ["Go", "K8s"] },
              { "id": 2, "name": "Sam", "skills": ["Rust", "WASM"] }
            ]
          }
        ]
      }
    ],
    "locations": {
      "hq": { "city": "San Francisco", "country": "US" },
      "offices": ["London", "Bangalore", "Tokyo"]
    }
  }
}`,
  large: Array.from({ length: 50 }, (_, i) => ({
    id: i + 1,
    name: `User ${i + 1}`,
    email: `user${i + 1}@example.com`,
    score: Math.floor(Math.random() * 100),
    active: i % 3 !== 0,
  })),
} as const

export type SampleKey = keyof typeof SAMPLES

export function getSampleJson(key: SampleKey): string {
  const sample = SAMPLES[key]
  if (typeof sample === 'string') return sample
  return JSON.stringify(sample, null, 2)
}
