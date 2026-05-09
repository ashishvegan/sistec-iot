const express = require("express")
const bodyParser = require("body-parser")
const sqlite3 = require("sqlite3").verbose()
const fs = require("fs")

const app = express()
app.use(bodyParser.urlencoded({extended:true}))
app.use(bodyParser.json())
app.use(express.static("public"))

const PORT = process.env.PORT || 3000

// timezone
process.env.TZ = "Asia/Kolkata"

// database
const db = new sqlite3.Database("database.db")

db.serialize(()=>{
db.run(`CREATE TABLE IF NOT EXISTS users(
id INTEGER PRIMARY KEY AUTOINCREMENT,
name TEXT,
email TEXT,
password TEXT
)`)

db.run(`CREATE TABLE IF NOT EXISTS sensor(
id INTEGER PRIMARY KEY AUTOINCREMENT,
temperature TEXT,
humidity TEXT,
time TEXT,
date TEXT
)`)
})

// register
app.post("/register",(req,res)=>{
const {name,email,password} = req.body
db.run("INSERT INTO users(name,email,password) VALUES(?,?,?)",[name,email,password])
res.send("Registered")
})

// login
app.post("/login",(req,res)=>{
const {email,password} = req.body
db.get("SELECT * FROM users WHERE email=? AND password=?",[email,password],(err,row)=>{
if(row){
res.json({status:"ok",name:row.name})
}else{
res.json({status:"fail"})
}
})
})

// save lcd text
app.post("/api/lcd/update",(req,res)=>{
let text=req.body.text
if(text.length>16) text=text.substring(0,16)
fs.writeFileSync("lcd.txt",text)
res.send("saved")
})

// fetch lcd text
app.get("/api/lcd",(req,res)=>{
if(!fs.existsSync("lcd.txt")) fs.writeFileSync("lcd.txt","WELCOME")
let data=fs.readFileSync("lcd.txt","utf8")
res.send(data)
})

// save sensor data
app.get("/api/save",(req,res)=>{

let temp=req.query.temp
let hum=req.query.hum

let now=new Date()

let time=now.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})
let date=now.toLocaleDateString("en-IN")

db.run("INSERT INTO sensor(temperature,humidity,time,date) VALUES(?,?,?,?)",
[temp,hum,time,date])

res.send("saved")
})

// fetch data
app.get("/api/data",(req,res)=>{
db.all("SELECT * FROM sensor ORDER BY id DESC",(err,rows)=>{
res.json(rows)
})
})

// latest
app.get("/api/latest",(req,res)=>{
db.get("SELECT * FROM sensor ORDER BY id DESC LIMIT 1",(err,row)=>{
res.json(row)
})
})

// delete
app.delete("/api/delete/:id",(req,res)=>{
db.run("DELETE FROM sensor WHERE id=?",[req.params.id])
res.send("deleted")
})

app.listen(PORT,()=>{
console.log("Server running")
})