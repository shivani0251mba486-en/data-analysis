export interface SampleDatasetDescriptor {
  id: string;
  title: string;
  fileName: string;
  domain: string;
  summary: string;
  csvContent: string;
}

export const SAMPLE_DATASETS: SampleDatasetDescriptor[] = [
  {
    id: "saas-churn",
    title: "SaaS Subscription Churn",
    fileName: "saas_customer_churn.csv",
    domain: "B2B SaaS · Retention",
    summary: "Customer tenure, plan tier, product usage, support tickets, and churn status with missing satisfaction scores.",
    csvContent: `customer_id,signup_date,plan_tier,billing_cycle,monthly_fee_usd,tenure_months,weekly_active_days,support_tickets_90d,nps_score,contract_auto_renew,churned
CUST-1001,2024-01-15,Enterprise,Annual,499,22,5.8,1,9,Yes,0
CUST-1002,2025-05-03,Starter,Monthly,29,6,1.2,5,4,No,1
CUST-1003,2024-08-19,Growth,Monthly,119,15,4.1,2,8,Yes,0
CUST-1004,2025-07-11,Starter,Monthly,29,4,0.8,4,,No,1
CUST-1005,2023-11-22,Enterprise,Annual,599,30,6.4,0,10,Yes,0
CUST-1006,2025-03-14,Growth,Monthly,119,8,1.9,6,3,No,1
CUST-1007,2024-04-02,Growth,Annual,99,19,4.9,1,8,Yes,0
CUST-1008,2025-08-29,Starter,Monthly,29,3,0.5,3,2,No,1
CUST-1009,2024-02-18,Enterprise,Annual,499,21,5.2,2,,Yes,0
CUST-1010,2025-01-09,Growth,Monthly,119,10,2.4,4,5,No,1
CUST-1011,2024-06-25,Starter,Annual,24,17,3.9,1,7,Yes,0
CUST-1012,2025-06-14,Starter,Monthly,29,5,1.1,5,3,No,1
CUST-1013,2024-03-08,Enterprise,Annual,699,20,6.1,1,9,Yes,0
CUST-1014,2025-04-21,Growth,Monthly,119,7,2.0,7,4,No,1
CUST-1015,2024-09-10,Growth,Annual,99,14,4.5,1,,Yes,0
CUST-1016,2025-02-17,Starter,Monthly,29,9,2.8,2,6,Yes,0
CUST-1017,2025-09-05,Growth,Monthly,119,2,1.0,6,2,No,1
CUST-1018,2023-12-01,Enterprise,Annual,499,29,5.9,0,9,Yes,0
CUST-1019,2025-05-19,Starter,Monthly,29,6,1.5,4,,No,1
CUST-1020,2024-07-30,Growth,Annual,99,16,4.7,2,8,Yes,0
CUST-1021,2024-10-12,Enterprise,Annual,599,13,5.0,1,8,Yes,0
CUST-1022,2025-07-22,Starter,Monthly,29,4,0.9,5,3,No,1
CUST-1023,2024-05-16,Growth,Monthly,119,18,4.3,2,7,Yes,0
CUST-1024,2025-03-29,Growth,Monthly,119,8,1.7,6,4,No,1
CUST-1025,2024-01-15,Enterprise,Annual,499,22,5.8,1,9,Yes,0`,
  },
  {
    id: "retail-sales",
    title: "Multi-Store Retail Demand",
    fileName: "retail_daily_sales.csv",
    domain: "Retail · Forecasting",
    summary: "Daily store revenue, footfall traffic, promo discounts, weather index, and unit volume across regions.",
    csvContent: `date,store_id,region,product_category,is_promo,discount_pct,footfall_visitors,avg_temp_c,units_sold,daily_revenue_usd
2026-01-02,STR-01,North,Apparel,0,0,410,6.2,124,4960.50
2026-01-03,STR-01,North,Apparel,1,15,620,5.8,215,7310.00
2026-01-04,STR-01,North,Apparel,1,15,590,7.1,198,6732.00
2026-01-02,STR-02,West,Electronics,0,0,340,14.5,68,14280.00
2026-01-03,STR-02,West,Electronics,0,0,395,15.0,79,16590.00
2026-01-04,STR-02,West,Electronics,1,10,540,14.8,118,22302.00
2026-01-05,STR-01,North,Apparel,0,0,360,4.9,105,4200.00
2026-01-06,STR-01,North,Apparel,0,0,385,5.4,114,4560.00
2026-01-05,STR-02,West,Electronics,0,0,310,13.2,61,12810.00
2026-01-06,STR-02,West,Electronics,1,20,690,13.9,164,27552.00
2026-01-07,STR-03,South,Home Goods,0,0,480,19.4,152,6840.00
2026-01-08,STR-03,South,Home Goods,1,15,710,20.1,248,9486.00
2026-01-09,STR-03,South,Home Goods,0,0,445,18.7,139,6255.00
2026-01-10,STR-01,North,Apparel,1,25,780,6.5,295,8850.00
2026-01-11,STR-01,North,Apparel,1,25,740,6.9,276,8280.00
2026-01-10,STR-02,West,Electronics,0,0,425,15.6,86,18060.00
2026-01-11,STR-02,West,Electronics,1,10,585,16.0,131,24759.00
2026-01-12,STR-03,South,Home Goods,0,0,430,19.0,134,6030.00
2026-01-13,STR-03,South,Home Goods,1,20,765,20.5,274,9864.00
2026-01-14,STR-01,North,Apparel,0,0,395,7.3,118,4720.00
2026-01-14,STR-02,West,Electronics,0,0,355,14.9,72,15120.00
2026-01-14,STR-03,South,Home Goods,0,0,455,19.8,144,6480.00`,
  },
  {
    id: "ecommerce-rfm",
    title: "E-Commerce Customer Behavior",
    fileName: "ecommerce_behavioral_segments.csv",
    domain: "Commerce · Segmentation",
    summary: "Order frequency, basket value, recency, return rate, and mobile share without a pre-labeled target.",
    csvContent: `account_key,acquisition_channel,orders_12m,avg_order_value_usd,days_since_last_order,return_rate_pct,mobile_session_share,email_open_rate,loyalty_points
ACC-401,Organic Search,14,88.40,12,4.2,0.72,0.48,1420
ACC-402,Paid Social,2,42.10,145,18.5,0.91,0.12,95
ACC-403,Email Referral,28,154.00,5,1.8,0.45,0.76,4820
ACC-404,Paid Search,6,67.50,38,8.0,0.64,0.31,540
ACC-405,Organic Search,19,112.30,9,3.5,0.58,0.54,2310
ACC-406,Paid Social,1,29.99,210,0.0,0.96,0.05,30
ACC-407,Direct,34,210.75,3,2.1,0.38,0.68,7890
ACC-408,Paid Search,4,55.20,84,12.5,0.82,0.22,280
ACC-409,Email Referral,11,94.60,19,5.4,0.61,0.62,1180
ACC-410,Organic Search,8,79.00,27,6.2,0.70,0.41,790
ACC-411,Paid Social,3,38.40,118,22.0,0.89,0.15,140
ACC-412,Direct,42,495.00,2,0.8,0.31,0.81,18500
ACC-413,Paid Search,7,71.80,44,7.1,0.66,0.29,610
ACC-414,Organic Search,16,105.20,14,4.0,0.55,0.51,1890
ACC-415,Paid Social,2,35.00,162,25.0,0.94,0.09,70
ACC-416,Email Referral,23,138.90,7,2.4,0.49,0.71,3640
ACC-417,Direct,12,92.10,21,4.8,0.52,0.44,1240
ACC-418,Paid Search,5,61.00,67,10.0,0.77,0.25,380`,
  },
];
