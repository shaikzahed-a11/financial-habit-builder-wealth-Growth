// ======================
// CONFIG
// ======================

const API = "http://localhost:5000/api";

let overviewChart = null;
let wealthChart = null;
let reportChart = null;

// ======================
// HELPERS
// ======================

function money(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0
    }).format(amount || 0);
}

function todayDate() {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().split("T")[0];
}

async function api(url, options = {}) {

    const token =
        localStorage.getItem("token");

    const response = await fetch(
        API + url,
        {
            headers: {
                "Content-Type": "application/json",
                "Authorization": token
                    ? `Bearer ${token}`
                    : ""
            },
            ...options
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.error || "Request failed"
        );
    }

    return data;
}

// ======================
// NAVIGATION
// ======================

document
.querySelectorAll(".nav-btn")
.forEach(button => {

    button.addEventListener("click", () => {

        document
        .querySelectorAll(".page")
        .forEach(page => {
            page.classList.remove("active");
        });

        document
        .querySelectorAll(".nav-btn")
        .forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        const page =
            button.dataset.page;

        document
            .getElementById(page)
            .classList.add("active");

        loadPage(page);

    });

});

// ======================
// DARK MODE
// ======================

const themeBtn =
    document.getElementById(
        "themeBtn"
    );

themeBtn?.addEventListener(
    "click",
    () => {

        document.body.classList.toggle(
            "dark"
        );

        themeBtn.innerText =
            document.body.classList.contains(
                "dark"
            )
            ? "☀ Light"
            : "🌙 Dark";

    }
);

// ======================
// SEARCH
// ======================

document
.getElementById("searchInput")
?.addEventListener("input", e => {

    const search =
        e.target.value.toLowerCase();

    document
    .querySelectorAll(
        ".item-card,tr"
    )
    .forEach(item => {

        item.style.display =
            item.innerText
                .toLowerCase()
                .includes(search)
                ? ""
                : "none";
    });

});

// ======================
// DASHBOARD
// ======================

async function loadDashboard() {

    try {

        const data =
            await api("/dashboard");

        document.getElementById(
            "balance"
        ).innerText =
            money(data.balance);

        document.getElementById(
            "income"
        ).innerText =
            money(data.income);

        document.getElementById(
            "expenses"
        ).innerText =
            money(data.expenses);

        document.getElementById(
            "savings"
        ).innerText =
            money(data.savings);

        document.getElementById(
            "networth"
        ).innerText =
            money(data.net_worth);

        document.getElementById(
            "connectionStatus"
        ).innerHTML =
            "🟢 Connected";

        const transactions =
            await api("/transactions");

        displayRecentTransactions(
            transactions
        );

        drawOverviewChart(
            transactions
        );

    } catch (error) {

        console.error(error);

        document.getElementById(
            "connectionStatus"
        ).innerHTML =
            "🔴 Disconnected";

    }

}

function displayRecentTransactions(data) {

    const container =
        document.getElementById(
            "recentTransactions"
        );

    const recent =
        data.slice(0, 5);

    if (!recent.length) {

        container.innerHTML =
            `<div class="item-card">
                No transactions found
             </div>`;

        return;
    }

    container.innerHTML =
        recent.map(item => `

        <div class="item-card">

            <h3>
                ${item.category}
            </h3>

            <p class="${
                item.type
            }">

            ${
                item.type === "income"
                ? "+"
                : "-"
            }

            ${money(item.amount)}

            </p>

            <small>
                ${item.txn_date}
            </small>

        </div>

    `).join("");
}

// ======================
// TRANSACTIONS
// ======================

document
.getElementById(
    "transactionForm"
)
?.addEventListener(
    "submit",
    async e => {

        e.preventDefault();

        const form =
            Object.fromEntries(
                new FormData(
                    e.target
                ).entries()
            );

        form.amount =
            Number(form.amount);

        try {

            await api(
                "/transactions",
                {
                    method: "POST",
                    body: JSON.stringify(
                        form
                    )
                }
            );

            e.target.reset();

            loadTransactions();
            loadDashboard();

        } catch(error) {

            alert(
                error.message
            );

        }

    }
);

async function loadTransactions() {

    const data =
        await api(
            "/transactions"
        );

    const table =
        document.getElementById(
            "transactionTable"
        );

    table.innerHTML =
        data.map(item => `

        <tr>

            <td>
                ${item.txn_date}
            </td>

            <td>
                ${item.type}
            </td>

            <td>
                ${item.category}
            </td>

            <td>
                ${money(item.amount)}
            </td>

            <td>
                ${
                    item.description || "-"
                }
            </td>

            <td>

                <button
                  onclick="deleteTransaction(${item.id})"
                  class="delete-btn">

                    Delete

                </button>

            </td>

        </tr>

    `).join("");

}

async function deleteTransaction(id){

    if(
      !confirm(
          "Delete transaction?"
      )
    ){
        return;
    }

    await api(
        `/transactions/${id}`,
        {
            method:"DELETE"
        }
    );

    loadTransactions();
    loadDashboard();

}

// ======================
// GOALS
// ======================

document
.getElementById("goalForm")
?.addEventListener(
 "submit",
 async e => {

  e.preventDefault();

  const form =
     Object.fromEntries(
       new FormData(
         e.target
       ).entries()
     );

  await api(
    "/goals",
    {
      method:"POST",
      body:JSON.stringify(form)
    }
  );

  e.target.reset();

  loadGoals();

 });

async function loadGoals(){

 const goals =
   await api("/goals");

 const list =
   document.getElementById(
     "goalList"
   );

 list.innerHTML =
   goals.map(goal => {

   const percent =
     Math.round(
       (
        goal.current_amount /
        goal.target_amount
       ) * 100
     );

   return `

   <div class="item-card">

      <h3>
       ${goal.title}
      </h3>

      <p>
       ${money(goal.current_amount)}
       /
       ${money(goal.target_amount)}
      </p>

      <div class="progress">

         <div
            class="progress-bar"
            style="width:${percent}%">
         </div>

      </div>

      <small>
        ${percent}% Complete
      </small>

   </div>

   `;

 }).join("");

}

// ======================
// HABITS
// ======================

document
.getElementById(
 "habitForm"
)
?.addEventListener(
 "submit",
 async e => {

    e.preventDefault();

    const form =
    Object.fromEntries(
        new FormData(
          e.target
        ).entries()
    );

    await api(
        "/habits",
        {
            method:"POST",
            body:JSON.stringify(
              form
            )
        }
    );

    e.target.reset();

    loadHabits();

 });

async function loadHabits(){

 const habits =
  await api("/habits");

 const list =
   document.getElementById(
      "habitList"
   );

 list.innerHTML =
 habits.map(habit => `

 <div class="item-card">

    <h3>
      🔥 ${habit.title}
    </h3>

    <p>
      Streak:
      ${habit.streak}
      days
    </p>

    <button
      onclick="completeHabit(${habit.id})"
      ${
        habit.is_done
          ? "disabled"
          : ""
      }>

      ${
       habit.is_done
       ? "Completed"
       : "Complete"
      }

    </button>

 </div>

 `).join("");

}

async function completeHabit(id){

 await api(
  `/habits/${id}/done`,
  {
   method:"PATCH"
  }
 );

 loadHabits();

}

// ======================
// CHARTS
// ======================

function drawOverviewChart(data){

 const ctx =
 document.getElementById(
   "overviewChart"
 );

 if(!ctx) return;

 if(overviewChart){
    overviewChart.destroy();
 }

 const income =
 data
 .filter(
   t => t.type === "income"
 )
 .reduce(
  (a,b)=>
     a + Number(
       b.amount
     ),
  0
 );

 const expense =
 data
 .filter(
   t => t.type === "expense"
 )
 .reduce(
  (a,b)=>
    a + Number(
     b.amount
    ),
  0
 );

 overviewChart =
 new Chart(ctx,{

  type:"bar",

  data:{
   labels:[
    "Income",
    "Expense"
   ],
   datasets:[
    {
      data:[
        income,
        expense
      ],
      backgroundColor:[
        "#22c55e",
        "#ef4444"
      ]
    }
   ]
  }

 });

}

// ======================
// REPORTS
// ======================

async function loadReports(){

 const reports =
  await api(
    "/reports/monthly"
  );

 const ctx =
 document.getElementById(
   "reportChart"
 );

 if(reportChart){
   reportChart.destroy();
 }

 reportChart =
 new Chart(ctx,{

  type:"bar",

  data:{

   labels:
     reports.map(
       r => r.month
     ),

   datasets:[
     {
        label:"Income",
        data:
          reports.map(
            r => r.income
          ),
        backgroundColor:
          "#22c55e"
     },
     {
        label:"Expenses",
        data:
          reports.map(
            r => r.expenses
          ),
        backgroundColor:
          "#ef4444"
     }
   ]

  }

 });

}

// ======================
// WEALTH
// ======================

async function loadWealth(){

 const data =
  await api(
   "/dashboard"
  );

 document.getElementById(
   "wealthValue"
 ).innerText =
 money(
   data.net_worth
 );

 const ctx =
 document.getElementById(
   "wealthChart"
 );

 if(
  wealthChart
 ){
  wealthChart.destroy();
 }

 wealthChart =
 new Chart(ctx,{

  type:"doughnut",

  data:{

   labels:[
     "Balance",
     "Savings"
   ],

   datasets:[
     {
      data:[
        data.balance,
        data.savings
      ],
      backgroundColor:[
        "#2563eb",
        "#22c55e"
      ]
     }
   ]

  }

 });

}

// ======================
// PAGE LOADER
// ======================

function loadPage(page){

 switch(page){

   case "dashboard":
      loadDashboard();
      break;

   case "transactions":
      loadTransactions();
      break;

   case "goals":
      loadGoals();
      break;

   case "habits":
      loadHabits();
      break;

   case "wealth":
      loadWealth();
      break;

   case "reports":
      loadReports();
      break;

 }

}

// ======================
// INIT
// ======================

window.addEventListener(
 "DOMContentLoaded",
 () => {

   loadDashboard();

   const dateField =
   document.querySelector(
     '[name="txn_date"]'
   );

   if(dateField){
     dateField.value =
       todayDate();
   }

 }
);