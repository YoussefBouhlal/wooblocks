# WooBlocks Storefront

The WooBlocks fashion storefront. This vocabulary distinguishes editorial presentation from the store's commercial records.

## Language

**Site identity**:
The merchant's configured site title and optional logo, representing their store rather than the theme.
_Avoid_: Theme identity, WooBlocks wordmark

**Theme identity**:
The WooBlocks name identifying the theme, distinct from the merchant's site identity.
_Avoid_: Store name, merchant branding

**Source storefront**:
The existing shopping experience used as the visual reference for WooBlocks.
_Avoid_: Parent theme

**Shipped defaults**:
The storefront appearance supplied by WooBlocks before a merchant customizes it, distinct from their saved design choices.
_Avoid_: Merchant styling, customized storefront

**Non-commerce fallback**:
The site's publishing experience when WooCommerce is unavailable, with shopping unavailable rather than simulated or redirected to another store.
_Avoid_: Demo store, replacement checkout

**Minimum supported WooCommerce version**:
The oldest WooCommerce release WooBlocks commits to supporting for its storefront, distinct from an older release that might happen to work.
_Avoid_: Oldest possible version, currently installed version

**Publishing minimum**:
The oldest WordPress and PHP releases WooBlocks commits to supporting without WooCommerce, distinct from the platform requirements of its commerce integration.
_Avoid_: Commerce minimum, currently installed platform

**WooCommerce compatibility screening**:
A limited assessment of WooBlocks storefront behavior on a specific WooCommerce, WordPress, and PHP combination, not complete storefront acceptance or a support promise.
_Avoid_: Full certification, guaranteed compatibility

**Publishing compatibility screening**:
A limited assessment of WooBlocks' non-commerce publishing experience on a specific WordPress and PHP combination, distinct from commerce support and complete release acceptance.
_Avoid_: Commerce certification, full compatibility audit

**Bundled resource**:
Material distributed with WooBlocks, including its code, layouts, fonts, and screenshot. Merchant uploads, separately installed WordPress or WooCommerce assets, and development-only dependencies are not bundled resources.
_Avoid_: Merchant media, installed dependency, development tooling

**Shipped template**:
A page layout supplied by WooBlocks before a merchant customizes it.
_Avoid_: Saved template, merchant layout

**Saved template**:
A merchant-saved page layout that overrides its shipped template.
_Avoid_: Shipped template, theme default

**Shipped pattern**:
A reusable arrangement of blocks supplied by WooBlocks, including arrangements used internally by templates rather than offered in the inserter.
_Avoid_: Saved template, synced pattern

**Pattern round trip**:
Editing, saving, and reopening the blocks instantiated from a shipped pattern in a suitable editable layout, distinct from editing the pattern's source or creating a synced pattern.
_Avoid_: Pattern source edit, synced-pattern audit

**WooCommerce-dependent layout**:
A shipped layout containing blocks that require WooCommerce to be available for editing, distinct from a publishing layout or an available publishing fallback.
_Avoid_: Broken publishing layout, plugin-free commerce layout

**Editorial section**:
A curated presentation of imagery and copy, such as a seasonal story or collection promotion. Its promotional claims do not establish actual prices or discounts.
_Avoid_: Discount rule, product record

**Catalog**:
The store's actual products, variations, prices, and availability.
_Avoid_: Demo collection

**Product category**:
A named grouping of products used for browsing the catalog.
_Avoid_: Page, editorial section

**Product search**:
A search limited to the store's products, distinct from general site-content search.
_Avoid_: General search

**Catalog pagination**:
Navigation between successive pages of product listings, retaining the chosen product search and sorting.
_Avoid_: Content pagination, discussion pagination

**Product review**:
A customer's feedback and optional rating about a product, distinct from comments on a blog post.
_Avoid_: Post discussion

**Verified purchaser**:
A customer whose purchase record establishes that they bought the product being reviewed, distinct from merely having a customer account.
_Avoid_: Registered customer, payment confirmation

**Store page**:
A page assigned to the Shop, Cart, Checkout, or My account role in the store, distinct from its title, address, or visual layout.
_Avoid_: Commerce page template, product category

**Cart**:
The customer's current selection of products and quantities before an order is placed.
_Avoid_: Order

**Cart drawer**:
A compact view of the current cart that opens without leaving the current page.
_Avoid_: Checkout

**Coupon**:
A code-based discount applied to the cart under the store's commercial rules, distinct from promotional claims in an editorial section.
_Avoid_: Editorial promotion, sale banner

**Shipping rate**:
A delivery option and its cost available for the cart's delivery address, distinct from product prices and sales tax.
_Avoid_: Tax rate, promotional delivery claim

**Tax-inclusive price**:
A product price that already contains applicable sales tax, distinct from a price to which tax is added.
_Avoid_: Tax-free price, additional tax

**Checkout**:
The step where a customer supplies delivery and payment information and places an order.
_Avoid_: Cart

**Order confirmation**:
The outcome shown to the customer after an order is placed. It is not, by itself, proof that payment has settled.
_Avoid_: Payment receipt

**Payment attempt**:
A shopper's attempt to pay for an order, distinct from the order itself. An unsuccessful attempt can be followed by another attempt without implying a new purchase.
_Avoid_: Order, successful payment

**Declined payment**:
A payment attempt rejected by the payment provider, distinct from a shopper choosing to stop authentication.
_Avoid_: Shopper-cancelled payment, cancelled order

**Shopper-cancelled payment**:
A payment attempt whose authentication the shopper explicitly exits before completion. This does not by itself determine the order's status.
_Avoid_: Declined payment, cancelled order

**Customer account**:
A shopper's registered identity with the store and its associated orders, addresses, and account details, distinct from an administrator account or a guest cart.
_Avoid_: Administrator account, guest session

**Post discussion**:
The comments and replies associated with a blog post, distinct from reviews of a product.
_Avoid_: Product reviews

**Posts index**:
The site's recent-posts listing, whether presented on the homepage or on a separate posts page.
_Avoid_: Catalog, publishing archive

**Publishing archive**:
A listing of posts grouped by category, tag, author, or publication date, distinct from a product listing.
_Avoid_: Catalog archive, posts index

**General search**:
A search of site content, distinct from a search limited to products.
_Avoid_: Product search, catalog search

**Listing pagination**:
Navigation between successive pages of a posts index, publishing archive, or search results.
_Avoid_: Content pagination, discussion pagination

**Content pagination**:
Navigation between sections of one post or page separated by page breaks.
_Avoid_: Listing pagination, discussion pagination

**Discussion pagination**:
Navigation between pages of comments within one post discussion.
_Avoid_: Content pagination, listing pagination

**Protected content**:
A post or page whose body requires a shared password to read, distinct from customer-account sign-in.
_Avoid_: Private account content, customer authentication

**Closed discussion**:
A post discussion that no longer accepts new comments or replies. Its existing comments remain part of the discussion.
_Avoid_: Deleted discussion, hidden discussion
