import { defineWidgetConfig } from "@medusajs/admin-sdk"
import type { AdminProduct, DetailWidgetProps } from "@medusajs/framework/types"
import { Container, Heading, Switch, Text, toast } from "@medusajs/ui"
import { useState } from "react"

// The storefront's "Featured" sort lists products with metadata.featured first.
const ProductFeaturedWidget = ({ data: product }: DetailWidgetProps<AdminProduct>) => {
  const [featured, setFeatured] = useState(product.metadata?.featured === true)
  const [saving, setSaving] = useState(false)

  const toggle = async (next: boolean) => {
    setSaving(true)
    setFeatured(next)
    try {
      const res = await fetch(`/admin/products/${product.id}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        // Medusa merges metadata keys; an empty string removes the key
        body: JSON.stringify({ metadata: { featured: next ? true : "" } }),
      })
      if (!res.ok) throw new Error("Request failed")
      toast.success(next ? "Featured on the shop." : "No longer featured.")
    } catch {
      setFeatured(!next)
      toast.error("Could not update Featured. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Container className="flex items-center justify-between gap-4 px-6 py-4">
      <div>
        <Heading level="h2">Featured</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Shown first when the shop is sorted by Featured.
        </Text>
      </div>
      <Switch checked={featured} disabled={saving} onCheckedChange={toggle} aria-label="Featured" />
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "product.details.side.before",
})

export default ProductFeaturedWidget
