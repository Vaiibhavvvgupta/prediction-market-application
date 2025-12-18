import { promises } from "dns";
import { type } from "os";
import Web3, { SignResult } from "web3";
const web3 = new Web3();




// export function (token_address:string,signAddress: string, signAddressKey: string,order_id:string,fromAddress:string,amount:string,timestamp:number,status:boolean) : Promise<void> {
// return;
// }

export type signatureData = {
     singnature : SignResult,
     amount: string,
     pool_id: string,
     winner : string 
}

export async function createSignature(signAddressKey: string,pool_id:string,winner:string,amount:string ): Promise<signatureData> {
    const rawAmount = Number(amount);
 
    try {  
      const messageHash =await web3.utils.soliditySha3(
          { type: 'address', value: winner },
          { type: 'uint256', value: pool_id },
          { type: 'uint256', value: rawAmount  },
      );
      const hash = messageHash || "";
      const signature =await web3.eth.accounts.sign(hash, signAddressKey);
      return {
            singnature: signature,
            pool_id: pool_id,
            amount: amount,
            winner: winner,
          };  
    } catch (error: any) {
      throw new Error ("getting error in singnature")
    }
  }