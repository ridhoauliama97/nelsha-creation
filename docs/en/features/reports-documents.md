# Reports & Documents

## Purpose

Provide operational visibility through reports and print/share-ready documents.

## Features Today

- sales report
- profit report
- Advanced Sales Insights
- public and internal transaction invoices
- 58mm / 80mm thermal receipts
- shipping label
- receivable PDF
- payable PDF

## Pages and Routes

- `dashboard/reports/sales`
- `dashboard/reports/profits`
- `dashboard/reports/insights`
- `pdf.transactions.invoice`
- `pdf.transactions.receipt`
- `pdf.transactions.shipping`
- `pdf.receivables.show`
- `pdf.payables.show`

## Permissions

- `reports-access`
- `profits-access`
- `reports-insights-access`
- document access follows the source module, such as `transactions-access`, `receivables-access`, and `payables-access`

## User Flow

1. the user opens the sales or profit report
2. the user filters the data
3. the user opens the related transaction or financial document
4. the document can be printed/shared

## Data Integration

- `transactions`
- `transaction_details`
- `profits`
- `receivables`
- `payables`
- `settings` for the store identity

## Advanced Sales Insights

The insights dashboard provides operational metrics such as sales per hour, cashier
performance, repeat customers, and a trend summary that help an owner make
data-driven decisions.

## Important Business Effects

- the sales and profit reports depend on transaction data quality
- sales returns and inventory corrections can affect how the related reports read operationally

## Current Limitations

- metric coverage follows the transaction, customer, and shift data available
- the analytics do not replace full accounting reports or forecasting

## Central Files

- `app/Http/Controllers/Reports/SalesReportController.php`
- `app/Http/Controllers/Reports/ProfitReportController.php`
- `app/Http/Controllers/DocumentController.php`
