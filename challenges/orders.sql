SELECT
    o.order_id,
    c.customer_name,
    o.order_total
FROM Orders AS o
INNER JOIN Customers AS c
    ON o.customer_id = c.customer_id;
