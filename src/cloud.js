import { initializeApp } from 'firebase/app'
import { getAuth,signInWithEmailAndPassword,sendPasswordResetEmail,signOut,connectAuthEmulator } from 'firebase/auth'
import { getFirestore, doc, onSnapshot, connectFirestoreEmulator } from 'firebase/firestore'
import { getFunctions, httpsCallable, connectFunctionsEmulator } from 'firebase/functions'

const local=import.meta.env.DEV
const projectId='demo-naiwa'
const config=local ? {projectId,apiKey:'demo-naiwa',appId:'demo-naiwa',authDomain:'localhost'} :
  import.meta.glob('./config.json',{eager:true,import:'default'})['./config.json']
const app=config?.projectId ? initializeApp(config) : null
export const auth=app && getAuth(app)
const db=app && getFirestore(app)
const functions=app && getFunctions(app,'asia-southeast1')
if(local){
  connectAuthEmulator(auth,'http://127.0.0.1:9099')
  connectFirestoreEmulator(db,'127.0.0.1',8080)
  connectFunctionsEmulator(functions,'127.0.0.1',5001)
}
export const login=(email,password,mode)=>mode==='reset'?sendPasswordResetEmail(auth,email):
  signInWithEmailAndPassword(auth,email,password)
export const logout=()=>signOut(auth)

export const watch=(user,receive,error)=>onSnapshot(doc(db,'users',user.uid),snap=>receive(snap.data()),error)
const study=app && httpsCallable(functions,'study',{timeout:30000})
export async function submit(task){return (await study(task)).data}


const tutor=app && httpsCallable(functions,'tutor',{timeout:35000})
export async function askTutor(input){return (await tutor(input)).data}

const recover=app && httpsCallable(functions,'recovery',{timeout:40000})
export async function recovery(input){return (await recover(input)).data}
