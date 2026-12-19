from typing import List, Dict, Any

class PricingService:
    BASE_FEE = 49.0
    COST_PER_WEEKLY_POST = 8.5
    ENGAGEMENT_COST_PER_TARGET = 3.0

    def calculate_quote(self, platforms: List[str], schedules: List[Dict[str, Any]], engagement_target_total: int) -> Dict[str, Any]:
        total_weekly_posts = sum(s.get("posts_per_week", 3) for s in schedules)
        platform_count = len(platforms)

        post_workload_cost = total_weekly_posts * self.COST_PER_WEEKLY_POST * 4.33 # month multiplier
        platform_base_cost = platform_count * 15.0
        engagement_cost = engagement_target_total * self.ENGAGEMENT_COST_PER_TARGET * 4.33

        monthly_price = round(self.BASE_FEE + platform_base_cost + post_workload_cost + engagement_cost, 2)

        return {
            "monthly_price": monthly_price,
            "breakdown": {
                "base_fee": self.BASE_FEE,
                "platform_base_cost": platform_base_cost,
                "post_workload_cost": round(post_workload_cost, 2),
                "engagement_cost": round(engagement_cost, 2),
                "total_weekly_posts": total_weekly_posts,
                "platform_count": platform_count
            },
            "included_allowances": {
                "ai_generations": total_weekly_posts * 3, # drafts & regenerations
                "team_seats": 5,
                "storage_gb": 50
            }
        }

pricing_service = PricingService()
